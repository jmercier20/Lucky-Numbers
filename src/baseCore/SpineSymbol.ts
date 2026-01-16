import { cachedSkeletonData } from "@/components/LoaderAssets/assetsState";
import { isDebug } from "@/constants/global";
import type { SpineAssetsKeys } from "@/types/assets.types";
import { type PixiPoint } from "@/types/pixi";
import { anchorToPivot } from "@/utils/sizes";
import * as SPINE_PIXI from "@esotericsoftware/spine-pixi-v8";
import { type Container, type PointData } from "pixi.js";

const SCALE_BASE = { x: 1, y: 1 };

export type SpineViewOptions = {
  width?: number;
  height?: number;
  scale?: number | PixiPoint;
  scaleTexture?: number;
  anchor?: PixiPoint;
  skinName?: string;
  assetKey: string;
  animationName?: string;
  trackIndex?: number;
  loop?: boolean;
  timeScale?: number;
  mixDuration?: number;
  debug?: boolean;
  parentContainer: Container;
};

export class SpineView extends SPINE_PIXI.Spine {
  private baseWidth?: number;
  private baseHeight?: number;
  private anchor?: PixiPoint;
  private options: SpineViewOptions;

  constructor(options: SpineViewOptions) {
    const { assetKey, width, height, anchor } = options;

    const spineData = cachedSkeletonData[assetKey as SpineAssetsKeys];
    super(spineData);
    this.options = options;
    this.baseWidth = width;
    this.baseHeight = height;
    this.anchor = anchor;
    this.initialize(spineData);
  }

  initialize(spineData: SPINE_PIXI.SkeletonData) {
    const {
      scale,
      skinName,
      animationName,
      trackIndex = 0,
      loop,
      timeScale = 1,
      mixDuration = 0,
    } = this.options;

    const scaleSize = this.getScaleSize(spineData);
    const finalScale = this.getFinalScale(scaleSize, scale);
    const pivot = this.getPivot(spineData);

    this.scale.set(finalScale.x, finalScale.y);
    if (typeof pivot === "number") this.pivot.set(pivot);
    else this.pivot.set(pivot.x, pivot.y);

    this.state.timeScale = timeScale;
    this.state.data.defaultMix = mixDuration;

    if (skinName) this.setSkin(skinName);
    if (animationName) this.setAnimation(trackIndex, animationName, loop);
  }

  private getScaleSize(spineData: SPINE_PIXI.SkeletonData): PointData {
    if (!spineData?.width || !spineData?.height) return SCALE_BASE;
    if (!this.baseWidth && !this.baseHeight) return SCALE_BASE;

    if (!this.baseWidth && this.baseHeight) {
      const k = this.baseHeight / spineData.height;
      return { x: k, y: k };
    }
    if (this.baseWidth && !this.baseHeight) {
      const k = this.baseWidth / spineData.width;
      return { x: k, y: k };
    }
    if (this.baseWidth && this.baseHeight) {
      return {
        x: this.baseWidth / spineData.width,
        y: this.baseHeight / spineData.height,
      };
    }
    return SCALE_BASE;
  }

  private getFinalScale(scaleSize: PointData, scaleProp?: number | PixiPoint): PointData {
    if (typeof scaleProp === "number") {
      return { x: scaleSize.x * scaleProp, y: scaleSize.y * scaleProp };
    }
    return {
      x: scaleSize.x * (scaleProp?.x ?? 1),
      y: scaleSize.y * (scaleProp?.y ?? 1),
    };
  }

  private getPivot(spineData: SPINE_PIXI.SkeletonData) {
    if (!spineData?.width || !spineData?.height) return 0;

    const factWidth = this.baseWidth || spineData.width;
    const factHeight = this.baseHeight || spineData.height;
    return anchorToPivot({
      anchor: this.anchor,
      sizes: { width: factWidth, height: factHeight },
    });
  }

  setAnimation(trackIndex: number, animationName: string, loop = false, speed?: number) {
    let track: SPINE_PIXI.TrackEntry | undefined;
    if (this.destroyed) return;
    const current = this.state.tracks[trackIndex];
    if (current && current.animation?.name !== animationName) {
      track = this.state.setEmptyAnimation(trackIndex, 0);
    }

    try {
      track = this.state.setAnimation(trackIndex, animationName, loop);
      if (speed) {
        track.timeScale = speed;
      }
      return track;
    } catch (err) {
      if (isDebug()) {
        console.error(`Failed to set animation "${animationName}"`, err);
        const available = this.skeleton.data.animations.map((a) => a.name);
        console.log("Available animations:", available);
      }
    }
  }

  setSkin(skinName: string) {
    const skin = this.skeleton.data.findSkin(skinName);
    if (!skin) {
      console.error(`Skin "${skinName}" not found.`);
      return;
    }
    this.skeleton.setSkin(skin);
    this.skeleton.setSlotsToSetupPose();
  }

  clearAnimations() {
    this.state.tracks.forEach((track, i) => {
      if (track) this.state.setEmptyAnimation(i, 0);
    });
  }
}
