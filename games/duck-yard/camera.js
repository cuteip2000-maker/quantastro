// 攝影機手勢：Google MediaPipe 手勢辨識（Apache 2.0）
// 影像只在這台裝置的瀏覽器裡分析，不會上傳到任何地方
const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

export async function openCamera(video, onResult, onStatus = () => {}) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('這個瀏覽器不能使用攝影機');
  onStatus('請允許使用攝影機…');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  video.srcObject = stream;
  video.muted = true; video.playsInline = true;
  await video.play();
  onStatus('載入手勢辨識 AI…');
  let rec;
  try {
    const { FilesetResolver, GestureRecognizer } = await import(LIB + '/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(LIB + '/wasm');
    const make = delegate => GestureRecognizer.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numHands: 1 });
    rec = await make('GPU').catch(() => make('CPU'));
  } catch (e) {
    stream.getTracks().forEach(t => t.stop());
    throw new Error('手勢辨識 AI 載入失敗（可能是網路擋住了）');
  }
  onStatus('');
  let on = true, last = -1;
  const tick = () => {
    if (!on) return;
    if (video.readyState >= 2 && video.currentTime !== last) {
      last = video.currentTime;
      try { onResult(rec.recognizeForVideo(video, performance.now())); } catch (e) { /* 偶爾一格失敗就跳過 */ }
    }
    setTimeout(tick, 60);                                // 每秒約 15 次就夠了，省電
  };
  tick();
  return { stop() { on = false; stream.getTracks().forEach(t => t.stop()); video.srcObject = null; rec.close(); } };
}
