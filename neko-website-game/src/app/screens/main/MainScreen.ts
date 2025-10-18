import { Container, Sprite, TextureSource, Assets } from "pixi.js";
import { gsap } from 'gsap';
import { engine } from "../../getEngine";
import { GifSprite } from "pixi.js/gif";
import * as PIXI from "pixi.js";


export class MainScreen extends Container {
  public static assetBundles = ["main"];

  private nekoIdle!: GifSprite;
  private nekoWalk!: GifSprite;
  private activeNeko!: GifSprite;

  private xTo?: (value: number) => void;
  private yTo?: (value: number) => void;

  private moveUp = false;
  private moveDown = false;
  private moveLeft = false;
  private moveRight = false;
  private speed = 30;

  // Mouse follow helpers
  private pointerIdleTimer: number | null = null;
  private lastPointerX: number | null = null;

  constructor() {
    super();
  }

  public async show(): Promise<void> {
    engine().audio.bgm.play("main/sounds/nekoBgm.mp3", { volume: 0.5 });

    // Background at original size (centered)
    const bgTexture = await Assets.load("bg5.png");
    const background = new Sprite(bgTexture);
    background.anchor.set(0.5);
    background.x = engine().screen.width / 2;
    background.y = engine().screen.height / 2;
    this.addChild(background);

    // enable event 
    background.eventMode = "static";
    background.cursor = "pointer";
    background.on("globalpointermove", this.onPointerMove);

    TextureSource.defaultOptions.scaleMode = "nearest";

    // log gif here
    const walkSource = await Assets.load("neko-walk-2.gif");
    const idleSource = await Assets.load("neko-stand.gif");

    // build gif sprite obj >.<
    this.nekoIdle = new GifSprite({ source: idleSource });
    this.nekoWalk = new GifSprite({ source: walkSource });

    const styleNeko = (s: GifSprite) => {
      s.anchor.set(0.5);
      s.width = 150;
      s.scale.y = s.scale.x;
      s.x = engine().screen.width / 2;
      s.y = engine().screen.height / 2;
    };
    styleNeko(this.nekoIdle);
    styleNeko(this.nekoWalk);

    //  dile -> neko not moving 
    this.addChild(this.nekoIdle, this.nekoWalk);
    this.nekoWalk.visible = false;
    this.activeNeko = this.nekoIdle;

    // GSAP -> this is the lib for moving mouse 
    this.resetQuickTo();

    // Keyboard + loop
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    engine().ticker.add(this.update);
  }

  private resetQuickTo() {
    this.xTo = gsap.quickTo(this.activeNeko, "x", { duration: 0.3, ease: "power3" });
    this.yTo = gsap.quickTo(this.activeNeko, "y", { duration: 0.3, ease: "power3" });
  }

  // ---------- Keyboard ----------
  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "w") this.moveUp = true;
    if (e.key === "ArrowDown" || e.key === "s") this.moveDown = true;
    if (e.key === "ArrowLeft" || e.key === "a") this.moveLeft = true;
    if (e.key === "ArrowRight" || e.key === "d") this.moveRight = true;
    this.updateGifState();
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "w") this.moveUp = false;
    if (e.key === "ArrowDown" || e.key === "s") this.moveDown = false;
    if (e.key === "ArrowLeft" || e.key === "a") this.moveLeft = false;
    if (e.key === "ArrowRight" || e.key === "d") this.moveRight = false;
    this.updateGifState();
  };

  private anyKeyDown() {
    return this.moveUp || this.moveDown || this.moveLeft || this.moveRight;
  }

  private onPointerMove = (e: PIXI.FederatedPointerEvent) => {
    if (!this.xTo || !this.yTo) return;

    // If keys are held, keyboard wins
    if (this.anyKeyDown()) return;

    // Convert to this container’s local coords to be safe
    const p = e.getLocalPosition(this);

    // Face the direction of travel
    if (this.lastPointerX !== null) {
      const dx = p.x - this.activeNeko.x;
      if (Math.abs(dx) > 0.5) {
        this.activeNeko.scale.x = dx < 0 ? -Math.abs(this.activeNeko.scale.x) : Math.abs(this.activeNeko.scale.x);
      }
    }
    this.lastPointerX = p.x;

    this.xTo(p.x);
    this.yTo(p.y);

    this.setWalkTemporarily();
  };

  private setWalkTemporarily() {
    if (this.activeNeko === this.nekoIdle) {
      this.swapActive(this.nekoWalk);
    }
    if (this.pointerIdleTimer !== null) {
      clearTimeout(this.pointerIdleTimer);
    }
    this.pointerIdleTimer = window.setTimeout(() => {
      this.pointerIdleTimer = null;
      if (!this.anyKeyDown()) this.swapActive(this.nekoIdle);
    }, 150);
  }

  // animation 
  private updateGifState() {
    const moving = this.anyKeyDown();
    const next = moving ? this.nekoWalk : this.nekoIdle;
    if (next !== this.activeNeko) this.swapActive(next);
  }

  private swapActive(next: GifSprite) {
    next.x = this.activeNeko.x;
    next.y = this.activeNeko.y;
    this.activeNeko.visible = false;
    next.visible = true;
    this.activeNeko = next;
    this.resetQuickTo();
  }

// main 
  private update = () => {
    if (!this.activeNeko || !this.xTo || !this.yTo) return;

  
    if (this.anyKeyDown()) {
      let newX = this.activeNeko.x;
      let newY = this.activeNeko.y;
      const delta = engine().ticker.deltaTime / 10;

      if (this.moveUp) newY -= this.speed * delta;
      if (this.moveDown) newY += this.speed * delta;
      if (this.moveLeft) newX -= this.speed * delta;
      if (this.moveRight) newX += this.speed * delta;

      // face left or right 
      if (this.moveLeft) this.activeNeko.scale.x = -Math.abs(this.activeNeko.scale.x);
      else if (this.moveRight) this.activeNeko.scale.x = Math.abs(this.activeNeko.scale.x);

      const screen = engine().screen;
      newX = Math.max(50, Math.min(screen.width - 50, newX));
      newY = Math.max(50, Math.min(screen.height - 50, newY));

      this.xTo(newX);
      this.yTo(newY);
    }
  };

  public async hide(): Promise<void> {
    engine().ticker.remove(this.update);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);

    const bg = this.children[0] as Sprite | undefined;
    if (bg) bg.off("globalpointermove", this.onPointerMove);

    if (this.pointerIdleTimer !== null) {
      clearTimeout(this.pointerIdleTimer);
      this.pointerIdleTimer = null;
    }
  }
}



// export class MainScreen extends Container {
//   public static assetBundles = ["main"];

//   private nekoIdle!: GifSprite;
//   private nekoWalk!: GifSprite;
//   private activeNeko!: GifSprite;

//   private xTo?: (value: number) => void;
//   private yTo?: (value: number) => void;

//   private moveUp = false;
//   private moveDown = false;
//   private moveLeft = false;
//   private moveRight = false;
//   private speed = 30;

//   constructor() {
//     super();
//   }

//   public async show(): Promise<void> {
//     engine().audio.bgm.play("main/sounds/nekoBgm.mp3", { volume: 0.5 });

//     // Background at original size (centered). Remove anchor lines if you want top-left.
//     const bgTexture = await Assets.load("bg5.png");
//     const background = new Sprite(bgTexture);
//     background.anchor.set(0.5);
//     background.x = engine().screen.width / 2;
//     background.y = engine().screen.height / 2;
//     this.addChild(background);

//     TextureSource.defaultOptions.scaleMode = "nearest";

//     // Load GIF sources
//     const walkSource = await Assets.load("neko-walk-2.gif");
//     const idleSource = await Assets.load("neko-stand.gif");

//     // Build both sprites
//     this.nekoIdle = new GifSprite({ source: idleSource });
//     this.nekoWalk = new GifSprite({ source: walkSource });

//     // Style helper
//     const styleNeko = (s: GifSprite) => {
//       s.anchor.set(0.5);
//       s.width = 150;                 // scale up size here
//       s.scale.y = s.scale.x;
//       s.x = engine().screen.width / 2;
//       s.y = engine().screen.height / 2;
//     };
//     styleNeko(this.nekoIdle);
//     styleNeko(this.nekoWalk);

//     // Add both; start idle visible
//     this.addChild(this.nekoIdle, this.nekoWalk);
//     this.nekoWalk.visible = false;
//     this.activeNeko = this.nekoIdle;

//     // GSAP quickTo for current active sprite
//     this.resetQuickTo();

//     // Input + loop
//     window.addEventListener("keydown", this.handleKeyDown);
//     window.addEventListener("keyup", this.handleKeyUp);
//     engine().ticker.add(this.update);
//   }

//   private resetQuickTo() {
//     // Recreate quickTo targets whenever activeNeko changes
//     this.xTo = gsap.quickTo(this.activeNeko, "x", { duration: 0.3, ease: "power3" });
//     this.yTo = gsap.quickTo(this.activeNeko, "y", { duration: 0.3, ease: "power3" });
//   }

//   private handleKeyDown = (e: KeyboardEvent) => {
//     if (e.key === "ArrowUp" || e.key === "w") this.moveUp = true;
//     if (e.key === "ArrowDown" || e.key === "s") this.moveDown = true;
//     if (e.key === "ArrowLeft" || e.key === "a") this.moveLeft = true;
//     if (e.key === "ArrowRight" || e.key === "d") this.moveRight = true;
//     this.updateGifState();
//   };

//   private handleKeyUp = (e: KeyboardEvent) => {
//     if (e.key === "ArrowUp" || e.key === "w") this.moveUp = false;
//     if (e.key === "ArrowDown" || e.key === "s") this.moveDown = false;
//     if (e.key === "ArrowLeft" || e.key === "a") this.moveLeft = false;
//     if (e.key === "ArrowRight" || e.key === "d") this.moveRight = false;
//     this.updateGifState();
//   };

//   private updateGifState() {
//     const moving = this.moveUp || this.moveDown || this.moveLeft || this.moveRight;
//     const next = moving ? this.nekoWalk : this.nekoIdle;
//     if (next === this.activeNeko) return;

//     // Keep new sprite at the old sprite’s position
//     next.x = this.activeNeko.x;
//     next.y = this.activeNeko.y;

//     // Swap visibility
//     this.activeNeko.visible = false;
//     next.visible = true;
//     this.activeNeko = next;

//     // Update GSAP targets to the new sprite
//     this.resetQuickTo();
//   }

//   private update = () => {
//     if (!this.activeNeko || !this.xTo || !this.yTo) return;

//     let newX = this.activeNeko.x;
//     let newY = this.activeNeko.y;

//     const delta = engine().ticker.deltaTime / 10;
//     if (this.moveUp) newY -= this.speed * delta;
//     if (this.moveDown) newY += this.speed * delta;
//     if (this.moveLeft) newX -= this.speed * delta;
//     if (this.moveRight) newX += this.speed * delta;

//     const screen = engine().screen;
//     newX = Math.max(50, Math.min(screen.width - 50, newX));
//     newY = Math.max(50, Math.min(screen.height - 50, newY));

//     this.xTo(newX);
//     this.yTo(newY);
//   };

//   public async hide(): Promise<void> {
//     engine().ticker.remove(this.update);
//     window.removeEventListener("keydown", this.handleKeyDown);
//     window.removeEventListener("keyup", this.handleKeyUp);
//   }
// }



// export class MainScreen extends Container {
//   public static assetBundles = ["main"];

//   private bunny!: Sprite;
//   private xTo?: (value: number) => void;
//   private yTo?: (value: number) => void;
//   private moveUp = false;
//   private moveDown = false;
//   private moveLeft = false;
//   private moveRight = false;
//   private speed = 30;

//   constructor() {
//     super();
//   }

//   public async show(): Promise<void> {
//     // Play BGM
//     engine().audio.bgm.play("main/sounds/nekoBgm.mp3", { volume: 0.5 });

//     // Load texture
//     TextureSource.defaultOptions.scaleMode = "nearest";
//     // const texture = await Assets.load("https://pixijs.com/assets/bunny.png");

//     const bgTexture = await Assets.load("bg3.png");
//     const background = new Sprite(bgTexture);
//     background.anchor.set(0.5);
//     background.x = engine().screen.width / 2;
//     background.y = engine().screen.height / 2;
//     this.addChild(background);

//     const source = await Assets.load('neko-walk-2.gif');
//     const neko = new GifSprite({ source });

//     // Create the bunny sprite

//     // Make neko bigger
//     this.bunny = neko;
//     this.bunny.width = 180; // increase from 100 to 180
//     this.bunny.scale.y = this.bunny.scale.x;
//     this.bunny.anchor.set(0.5);
//     this.bunny.x = engine().screen.width / 2;
//     this.bunny.y = engine().screen.height / 2;

//     this.addChild(this.bunny);

//     // GSAP smooth tween helpers
//     this.xTo = gsap.quickTo(this.bunny, "x", { duration: 0.3, ease: "power3" });
//     this.yTo = gsap.quickTo(this.bunny, "y", { duration: 0.3, ease: "power3" });

//     // Keyboard controls
//     window.addEventListener("keydown", this.handleKeyDown);
//     window.addEventListener("keyup", this.handleKeyUp);

//     // Add update loop
//     engine().ticker.add(this.update);
//   }

//   private handleKeyDown = (e: KeyboardEvent) => {
//     if (e.key === "ArrowUp" || e.key === "w") this.moveUp = true;
//     if (e.key === "ArrowDown" || e.key === "s") this.moveDown = true;
//     if (e.key === "ArrowLeft" || e.key === "a") this.moveLeft = true;
//     if (e.key === "ArrowRight" || e.key === "d") this.moveRight = true;
//   };

//   private handleKeyUp = (e: KeyboardEvent) => {
//     if (e.key === "ArrowUp" || e.key === "w") this.moveUp = false;
//     if (e.key === "ArrowDown" || e.key === "s") this.moveDown = false;
//     if (e.key === "ArrowLeft" || e.key === "a") this.moveLeft = false;
//     if (e.key === "ArrowRight" || e.key === "d") this.moveRight = false;
//   };

//   private update = () => {
//     if (!this.bunny || !this.xTo || !this.yTo) return;

//     let newX = this.bunny.x;
//     let newY = this.bunny.y;

//     // Movement logic
//     const delta = engine().ticker.deltaTime / 10;
//     if (this.moveUp) newY -= this.speed * delta;
//     if (this.moveDown) newY += this.speed * delta;
//     if (this.moveLeft) newX -= this.speed * delta;
//     if (this.moveRight) newX += this.speed * delta;

//     // Screen bounds
//     const screen = engine().screen;
//     newX = Math.max(50, Math.min(screen.width - 50, newX));
//     newY = Math.max(50, Math.min(screen.height - 50, newY));

//     // Smoothly update position
//     this.xTo(newX);
//     this.yTo(newY);
//   };

//   public async hide(): Promise<void> {
//     // Stop updating and remove listeners
//     engine().ticker.remove(this.update);
//     window.removeEventListener("keydown", this.handleKeyDown);
//     window.removeEventListener("keyup", this.handleKeyUp);
//   }
// }
