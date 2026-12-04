import basisTranscoderUrl from "./assets/basis/basis-transcoder.js?url";
import basisTranscoderWasmUrl from "./assets/basis/basis-transcoder.wasm?url";
import movingExtrasModel from "./assets/models/moving-extras.glb?url";
import pandaModel from "./assets/models/panda.glb?url";
import scene1Model from "./assets/models/scene-1.glb?url";
import scene2Model from "./assets/models/scene-2.glb?url";
import scene3Model from "./assets/models/scene-3.glb?url";
import scene4Model from "./assets/models/scene-4.glb?url";
import singleSheetModel from "./assets/models/single-sheet.glb?url";
import desertTexture from "./assets/textures/desert.ktx2?url";
import dirtTexture from "./assets/textures/dirt.ktx2?url";
import kpopTexture from "./assets/textures/kpop.ktx2?url";
import movingExtrasTexture from "./assets/textures/moving-extras.ktx2?url";
import notWaterfallTexture from "./assets/textures/not-waterfall.ktx2?url";
import pirateTexture from "./assets/textures/pirate.ktx2?url";
import regularTexture from "./assets/textures/regular.ktx2?url";
import samuraiTexture from "./assets/textures/samurai.ktx2?url";
import scene1BackgroundTexture from "./assets/textures/scene-1-bg.ktx2?url";
import scene1Texture from "./assets/textures/scene-1.ktx2?url";
import scene2Texture from "./assets/textures/scene-2.ktx2?url";
import scene3Texture from "./assets/textures/scene-3.ktx2?url";
import scene4Texture from "./assets/textures/scene-4.ktx2?url";
import singleSheetTexture from "./assets/textures/single-sheet.ktx2?url";
import waterfallOneTexture from "./assets/textures/waterfall-one.ktx2?url";
import waterfallTwoTexture from "./assets/textures/waterfall-two.ktx2?url";
import zombieTexture from "./assets/textures/zombie.ktx2?url";

export const cartoonRealityAssets = {
  basis: {
    transcoderPath: basisTranscoderUrl.slice(
      0,
      basisTranscoderUrl.lastIndexOf("/") + 1,
    ),
    transcoderUrl: basisTranscoderUrl,
    wasmUrl: basisTranscoderWasmUrl,
  },
  models: {
    movingExtras: movingExtrasModel,
    panda: pandaModel,
    scene1: scene1Model,
    scene2: scene2Model,
    scene3: scene3Model,
    scene4: scene4Model,
    singleSheet: singleSheetModel,
  },
  textures: {
    desert: desertTexture,
    dirt: dirtTexture,
    kpop: kpopTexture,
    movingExtras: movingExtrasTexture,
    notWaterfall: notWaterfallTexture,
    pirate: pirateTexture,
    regular: regularTexture,
    samurai: samuraiTexture,
    scene1Background: scene1BackgroundTexture,
    scene1: scene1Texture,
    scene2: scene2Texture,
    scene3: scene3Texture,
    scene4: scene4Texture,
    singleSheet: singleSheetTexture,
    waterfallOne: waterfallOneTexture,
    waterfallTwo: waterfallTwoTexture,
    zombie: zombieTexture,
  },
} as const;
