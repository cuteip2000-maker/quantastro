# 鴨子院子網頁版


## 來源與授權

本頁供教學與科普使用，非商業用途，免費開放。

- 鴨子外型（`data/duck.bin`、`data/yard*.mjb` 內的碰撞網格）：© Pollen Robotics，
  改作自 [microduck_rl](https://github.com/pollen-robotics/microduck_rl) commit `0daab160` 的 STL。
  **已修改**：三角面簡化並合併、碰撞網格改為簡化凸包、部分鴨子換色。
  原作與本改作皆為 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，不可商用。
- 機器人描述與觀測、控制流程：microduck_rl，Apache 2.0（已修改；院子場景為另外製作）。
  加上嘴巴關節（官方檔案把下嘴固定在頭上），開合範圍取自 [pollen-robotics/microduck](https://github.com/pollen-robotics/microduck)；叼住後用軟性固定代替軟墊摩擦（簡化）。
- AI 策略（`data/` 內其餘 6 個 `.bin`）：
  [microduck-policies](https://huggingface.co/pollen-robotics/microduck-policies) revision `236d1835`，
  Apache 2.0，已由 ONNX 轉存為純數值。
- 馬達模型：[Rhoban/bam](https://github.com/Rhoban/bam) commit `57d13ead`，Apache 2.0，以 JavaScript 改寫。
- 物理引擎：[MuJoCo](https://github.com/google-deepmind/mujoco) 4.0.1 網頁版，Apache 2.0。
- 畫面：[three.js](https://github.com/mrdoob/three.js) r180，MIT。

授權全文：`LICENSE-Apache-2.0.txt`、`LICENSE-MODELS.md`、`vendor/three-LICENSE.txt`。
