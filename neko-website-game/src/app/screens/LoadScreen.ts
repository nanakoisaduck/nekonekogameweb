import { Assets, Container, Sprite, Texture } from "pixi.js";
import { animate, ObjectTarget } from "motion"; // if you're using motion/gsap/etc
import { GifSprite } from "pixi.js/gif";
// import CircularProgressBar from "...";

export class LoadScreen extends Container {
  public static assetBundles = ["preload"];

  private nekoLogo: Sprite | null = null;
  // private progressBar: CircularProgressBar;

  constructor() {
    super();

    // this.progressBar = new CircularProgressBar({
    //   backgroundColor: "#ffc4f7ff",
    //   fillColor: "#ff71a1ff",
    //   radius: 100,
    //   lineWidth: 15,
    //   value: 20,
    //   backgroundAlpha: 0.5,
    //   fillAlpha: 0.8,
    //   cap: "round",
    // });

    // // center-origin tweak from your code
    // this.progressBar.x += this.progressBar.width / 2;
    // this.progressBar.y += -this.progressBar.height / 2;

    // this.addChild(this.progressBar);
  }

  public onLoad() {

  }


  /** Show screen with animations */
  public async show() {
    this.alpha = 1;
    // If logo already created, skip loading again

    // pick ONE asset and stick with it: either .png or .gif
    // Option A: use the preloaded bundle key (fastest if already in assetBundles)
    // const texture = Texture.from("nekoLogoLoading.png");

    // Option B: load on demand (works even if not in the bundle)
    const source = await Assets.load('nekoLogoLoading.gif');
    const logo = new GifSprite({ source });
    logo.anchor.set(-0.2, -0.2);
    logo.scale.set(1);

    this.nekoLogo = logo;
    this.addChild(this.nekoLogo);

  }

  /** Hide screen with animations */
  public async hide() {
    await animate(this, { alpha: 0 } as ObjectTarget<this>, {
      duration: 0.3,
      ease: "linear",
      delay: 1,
    });
  }
}