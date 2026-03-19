const state = {
  imageSrc: null,
  model: null,
  stickers: [],
  selectedStickerId: null,
  deferredPrompt: null,
  moodLabel: '대기 중',
  lastRecommendations: ['✨', '💖', '🌷', '🫧', '📸'],
};

const PRESETS = [
  { name: '러블리', emojis: ['💖', '🎀', '🫧', '🌷', '💗'] },
  { name: '키치', emojis: ['⭐️', '🍒', '💿', '💘', '🦄'] },
  { name: '심플', emojis: ['🤍', '✨', '📷', '☁️', '🪞'] },
  { name: '반짝무드', emojis: ['✨', '🌟', '💫', '🪩', '⚡️'] },
  { name: '카페감성', emojis: ['☕️', '🥐', '🤎', '📖', '🕯️'] },
  { name: '여행무드', emojis: ['🌤️', '🧳', '📍', '🌊', '🗺️'] },
];

const EMOJI_MAP = [
  { keywords: ['dog', 'puppy'], mood: '강아지', emojis: ['🐶', '🐾', '🦴', '💛', '✨'] },
  { keywords: ['cat', 'kitten'], mood: '고양이', emojis: ['🐱', '🐾', '🧶', '💗', '🌙'] },
  { keywords: ['food', 'plate', 'pizza', 'burger', 'dish'], mood: '음식', emojis: ['🍽️', '✨', '💛', '😋', '🥄'] },
  { keywords: ['coffee', 'espresso', 'cup'], mood: '카페', emojis: ['☕️', '🤎', '📖', '✨', '🕯️'] },
  { keywords: ['beach', 'ocean', 'sea', 'sandbar'], mood: '바다', emojis: ['🌊', '🐚', '☀️', '🫧', '🏝️'] },
  { keywords: ['flower', 'plant', 'garden'], mood: '꽃', emojis: ['🌸', '🌷', '🪴', '💖', '🫧'] },
  { keywords: ['sky', 'cloud', 'sunset'], mood: '하늘', emojis: ['☁️', '✨', '🪽', '🌤️', '💫'] },
  { keywords: ['book', 'notebook', 'library'], mood: '공부', emojis: ['📚', '✏️', '🤍', '🫧', '☕️'] },
  { keywords: ['person', 'face', 'girl', 'boy'], mood: '인물', emojis: ['💖', '✨', '🫶', '🌷', '📸'] },
  { keywords: ['car', 'bus', 'train'], mood: '이동', emojis: ['🚗', '💨', '🗺️', '✨', '📍'] },
  { keywords: ['bird'], mood: '새', emojis: ['🐦', '☁️', '✨', '🌿', '💫'] },
  { keywords: ['horse'], mood: '말', emojis: ['🐴', '🌾', '☀️', '✨', '🤎'] },
];

const imageInput = document.getElementById('imageInput');
const uploadZone = document.getElementById('uploadZone');
const analyzeBtn = document.getElementById('analyzeBtn');
const saveBtn = document.getElementById('saveBtn');
const resetBtn = document.getElementById('resetBtn');
const centerAllBtn = document.getElementById('centerAllBtn');
const randomMoodBtn = document.getElementById('randomMoodBtn');
const previewImage = document.getElementById('previewImage');
const emptyState = document.getElementById('emptyState');
const recommendations = document.getElementById('recommendations');
const presetGrid = document.getElementById('presetGrid');
const stickerLayer = document.getElementById('stickerLayer');
const statusText = document.getElementById('statusText');
const analysisSummary = document.getElementById('analysisSummary');
const moodBadge = document.getElementById('moodBadge');
const installBtn = document.getElementById('installBtn');
const sizeRange = document.getElementById('sizeRange');
const rotateRange = document.getElementById('rotateRange');
const opacityRange = document.getElementById('opacityRange');
const duplicateBtn = document.getElementById('duplicateBtn');
const deleteBtn = document.getElementById('deleteBtn');

function init() {
  renderPresets();
  renderRecommendations(state.lastRecommendations);
  bindEvents();
  registerServiceWorker();
}

function bindEvents() {
  imageInput.addEventListener('change', (e) => handleFile(e.target.files?.[0]));

  ['dragenter', 'dragover'].forEach((eventName) => {
    uploadZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      uploadZone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    uploadZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      if (eventName === 'drop') {
        handleFile(e.dataTransfer?.files?.[0]);
      }
      uploadZone.classList.remove('dragover');
    });
  });

  analyzeBtn.addEventListener('click', analyzeImage);
  saveBtn.addEventListener('click', exportImage);
  resetBtn.addEventListener('click', resetStickers);
  centerAllBtn.addEventListener('click', autoPlaceRecommendations);
  randomMoodBtn.addEventListener('click', applyRandomPreset);

  sizeRange.addEventListener('input', () => updateSelectedSticker({ size: Number(sizeRange.value) }));
  rotateRange.addEventListener('input', () => updateSelectedSticker({ rotation: Number(rotateRange.value) }));
  opacityRange.addEventListener('input', () => updateSelectedSticker({ opacity: Number(opacityRange.value) }));
  duplicateBtn.addEventListener('click', duplicateSelectedSticker);
  deleteBtn.addEventListener('click', deleteSelectedSticker);

  stickerLayer.addEventListener('pointerdown', startStickerDrag);
  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', stopStickerDrag);

  document.getElementById('editorStage').addEventListener('pointerdown', (e) => {
    if (e.target === stickerLayer || e.target === previewImage) {
      selectSticker(null);
    }
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredPrompt = e;
    installBtn.classList.remove('hidden');
  });

  installBtn.addEventListener('click', async () => {
    if (!state.deferredPrompt) return;
    state.deferredPrompt.prompt();
    await state.deferredPrompt.userChoice;
    state.deferredPrompt = null;
    installBtn.classList.add('hidden');
  });
}

function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('이미지 파일만 업로드할 수 있어요.');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    state.imageSrc = reader.result;
    previewImage.src = state.imageSrc;
    previewImage.style.display = 'block';
    emptyState.classList.add('hidden');
    analyzeBtn.disabled = false;
    saveBtn.disabled = false;
    resetBtn.disabled = false;
    centerAllBtn.disabled = false;
    randomMoodBtn.disabled = false;
    statusText.textContent = '사진 준비 완료! 분석하거나 바로 스티커를 붙여보세요.';
    analysisSummary.textContent = '기본 추천 이모티콘을 먼저 보여주고 있어요.';
    moodBadge.textContent = '준비 완료';
    resetStickers(false);
    showToast('사진이 업로드됐어요 ✨');
  };
  reader.readAsDataURL(file);
}

async function loadModel() {
  if (state.model) return state.model;
  statusText.textContent = 'AI 모델을 불러오는 중이에요...';
  state.model = await mobilenet.load();
  return state.model;
}

async function analyzeImage() {
  if (!state.imageSrc) return;

  try {
    analyzeBtn.disabled = true;
    statusText.textContent = '사진을 분석하고 있어요...';

    const model = await loadModel();
    const predictions = await model.classify(previewImage);
    const paletteMood = inferPaletteMood(previewImage);
    const mapped = mapPredictionsToEmojis(predictions, paletteMood);

    state.lastRecommendations = mapped.emojis;
    state.moodLabel = mapped.mood;

    renderRecommendations(mapped.emojis);
    moodBadge.textContent = mapped.mood;
    analysisSummary.textContent = `${mapped.summary} · 추천 키워드: ${mapped.labels.join(', ') || '감성 위주 추천'}`;
    statusText.textContent = '추천 완료! 마음에 드는 이모티콘을 눌러 사진에 추가해보세요.';
    showToast(`추천 무드: ${mapped.mood}`);
  } catch (error) {
    console.error(error);
    const fallback = fallbackRecommendation(previewImage);
    state.lastRecommendations = fallback.emojis;
    state.moodLabel = fallback.mood;
    renderRecommendations(fallback.emojis);
    moodBadge.textContent = fallback.mood;
    analysisSummary.textContent = fallback.summary;
    statusText.textContent = '기본 추천으로 보여드렸어요. 그래도 바로 꾸밀 수 있어요!';
    showToast('AI 분석 대신 기본 추천을 보여줬어요.');
  } finally {
    analyzeBtn.disabled = false;
  }
}

function mapPredictionsToEmojis(predictions, paletteMood) {
  const labels = predictions.map((item) => item.className.toLowerCase());
  let selected = null;

  for (const label of labels) {
    for (const entry of EMOJI_MAP) {
      if (entry.keywords.some((keyword) => label.includes(keyword))) {
        selected = entry;
        break;
      }
    }
    if (selected) break;
  }

  const fallback = fallbackRecommendation(previewImage, paletteMood);
  const emojis = unique([...((selected && selected.emojis) || []), ...fallback.emojis]).slice(0, 8);
  const mood = selected ? `${selected.mood} + ${fallback.mood}` : fallback.mood;

  return {
    mood,
    emojis,
    labels: labels.slice(0, 3),
    summary: selected
      ? `사진을 ${selected.mood} 느낌으로 인식했고 색감은 ${fallback.mood} 쪽으로 봤어요.`
      : fallback.summary,
  };
}

function inferPaletteMood(img) {
  const canvas = document.createElement('canvas');
  const size = 32;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  let totalR = 0, totalG = 0, totalB = 0, brightness = 0;
  for (let i = 0; i < data.length; i += 4) {
    totalR += data[i];
    totalG += data[i + 1];
    totalB += data[i + 2];
    brightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
  }

  const pixelCount = data.length / 4;
  const avgR = totalR / pixelCount;
  const avgG = totalG / pixelCount;
  const avgB = totalB / pixelCount;
  const avgBrightness = brightness / pixelCount;

  if (avgB > avgR + 12 && avgB > avgG + 6) {
    return { mood: '청량무드', emojis: ['🫧', '🌊', '💎', '☁️', '✨'] };
  }
  if (avgR > avgB + 18 && avgR > avgG + 8) {
    return { mood: '따뜻무드', emojis: ['☀️', '🤎', '🌼', '✨', '🧡'] };
  }
  if (avgG > avgR + 8 && avgG > avgB + 8) {
    return { mood: '내추럴무드', emojis: ['🌿', '🪴', '🍀', '☁️', '✨'] };
  }
  if (avgBrightness < 95) {
    return { mood: '야간무드', emojis: ['🌙', '⭐️', '🖤', '✨', '💫'] };
  }
  return { mood: '파스텔무드', emojis: ['💖', '🫧', '✨', '🌷', '🤍'] };
}

function fallbackRecommendation(img, presetMood) {
  const result = presetMood || inferPaletteMood(img);
  return {
    mood: result.mood,
    emojis: result.emojis,
    summary: `사진 색감을 바탕으로 ${result.mood} 이모티콘을 추천했어요.`,
  };
}

function renderRecommendations(emojis) {
  recommendations.innerHTML = '';
  emojis.forEach((emoji) => {
    const btn = document.createElement('button');
    btn.className = 'emoji-chip';
    btn.type = 'button';
    btn.textContent = emoji;
    btn.title = `${emoji} 추가`;
    btn.addEventListener('click', () => addSticker(emoji));
    recommendations.appendChild(btn);
  });
}

function renderPresets() {
  presetGrid.innerHTML = '';
  PRESETS.forEach((preset) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-card';
    btn.innerHTML = `
      <div class="preset-title">${preset.name}</div>
      <div class="preset-emojis">${preset.emojis.join(' ')}</div>
    `;
    btn.addEventListener('click', () => {
      renderRecommendations(preset.emojis);
      moodBadge.textContent = preset.name;
      analysisSummary.textContent = `${preset.name} 세트로 바로 꾸밀 수 있어요.`;
      state.lastRecommendations = preset.emojis;
    });
    presetGrid.appendChild(btn);
  });
}

function addSticker(emoji, options = {}) {
  if (!state.imageSrc) {
    showToast('먼저 사진을 업로드해 주세요.');
    return;
  }

  const stageRect = stickerLayer.getBoundingClientRect();
  const sticker = {
    id: crypto.randomUUID(),
    emoji,
    x: options.x ?? stageRect.width * (0.2 + Math.random() * 0.6),
    y: options.y ?? stageRect.height * (0.2 + Math.random() * 0.6),
    size: options.size ?? 64,
    rotation: options.rotation ?? Math.round(Math.random() * 24 - 12),
    opacity: options.opacity ?? 1,
  };
  state.stickers.push(sticker);
  renderStickers();
  selectSticker(sticker.id);
}

function renderStickers() {
  stickerLayer.innerHTML = '';
  state.stickers.forEach((sticker) => {
    const node = document.createElement('div');
    node.className = `sticker ${state.selectedStickerId === sticker.id ? 'selected' : ''}`;
    node.dataset.id = sticker.id;
    node.textContent = sticker.emoji;
    node.style.left = `${sticker.x}px`;
    node.style.top = `${sticker.y}px`;
    node.style.fontSize = `${sticker.size}px`;
    node.style.opacity = String(sticker.opacity);
    node.style.transform = `translate(-50%, -50%) rotate(${sticker.rotation}deg)`;
    stickerLayer.appendChild(node);
  });
}

function selectSticker(id) {
  state.selectedStickerId = id;
  renderStickers();
  const sticker = state.stickers.find((item) => item.id === id);
  const enabled = Boolean(sticker);
  sizeRange.disabled = !enabled;
  rotateRange.disabled = !enabled;
  opacityRange.disabled = !enabled;
  duplicateBtn.disabled = !enabled;
  deleteBtn.disabled = !enabled;

  if (sticker) {
    sizeRange.value = sticker.size;
    rotateRange.value = sticker.rotation;
    opacityRange.value = sticker.opacity;
  }
}

function updateSelectedSticker(patch) {
  const sticker = state.stickers.find((item) => item.id === state.selectedStickerId);
  if (!sticker) return;
  Object.assign(sticker, patch);
  renderStickers();
}

function duplicateSelectedSticker() {
  const sticker = state.stickers.find((item) => item.id === state.selectedStickerId);
  if (!sticker) return;
  addSticker(sticker.emoji, {
    x: sticker.x + 28,
    y: sticker.y + 28,
    size: sticker.size,
    rotation: sticker.rotation,
    opacity: sticker.opacity,
  });
}

function deleteSelectedSticker() {
  if (!state.selectedStickerId) return;
  state.stickers = state.stickers.filter((item) => item.id !== state.selectedStickerId);
  selectSticker(null);
  renderStickers();
}

function resetStickers(showMessage = true) {
  state.stickers = [];
  selectSticker(null);
  renderStickers();
  if (showMessage) showToast('스티커를 모두 지웠어요.');
}

function autoPlaceRecommendations() {
  if (!state.imageSrc) return;
  resetStickers(false);
  const stageRect = stickerLayer.getBoundingClientRect();
  const positions = [
    [0.18, 0.18], [0.82, 0.2], [0.22, 0.82], [0.78, 0.82], [0.5, 0.16], [0.16, 0.5], [0.84, 0.5], [0.5, 0.84],
  ];

  state.lastRecommendations.slice(0, 6).forEach((emoji, index) => {
    const [px, py] = positions[index % positions.length];
    addSticker(emoji, {
      x: stageRect.width * px,
      y: stageRect.height * py,
      size: 60 + (index % 3) * 8,
      rotation: (index % 2 === 0 ? -1 : 1) * (6 + index * 2),
      opacity: 0.95,
    });
  });
  showToast('추천 이모티콘을 자동 배치했어요.');
}

function applyRandomPreset() {
  const preset = PRESETS[Math.floor(Math.random() * PRESETS.length)];
  renderRecommendations(preset.emojis);
  state.lastRecommendations = preset.emojis;
  moodBadge.textContent = `${preset.name}`;
  analysisSummary.textContent = `${preset.name} 세트를 랜덤으로 불러왔어요.`;
  showToast(`${preset.name} 무드로 바꿨어요.`);
}

let dragging = null;
function startStickerDrag(event) {
  const stickerNode = event.target.closest('.sticker');
  if (!stickerNode) return;

  const id = stickerNode.dataset.id;
  selectSticker(id);
  const sticker = state.stickers.find((item) => item.id === id);
  if (!sticker) return;

  const layerRect = stickerLayer.getBoundingClientRect();
  dragging = {
    id,
    offsetX: event.clientX - (layerRect.left + sticker.x),
    offsetY: event.clientY - (layerRect.top + sticker.y),
  };
  stickerNode.setPointerCapture?.(event.pointerId);
}

function onPointerMove(event) {
  if (!dragging) return;
  const sticker = state.stickers.find((item) => item.id === dragging.id);
  if (!sticker) return;

  const layerRect = stickerLayer.getBoundingClientRect();
  sticker.x = clamp(event.clientX - layerRect.left - dragging.offsetX, 24, layerRect.width - 24);
  sticker.y = clamp(event.clientY - layerRect.top - dragging.offsetY, 24, layerRect.height - 24);
  renderStickers();
}

function stopStickerDrag() {
  dragging = null;
}

async function exportImage() {
  if (!state.imageSrc) return;

  const canvas = document.createElement('canvas');
  const naturalWidth = previewImage.naturalWidth;
  const naturalHeight = previewImage.naturalHeight;
  canvas.width = naturalWidth;
  canvas.height = naturalHeight;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, naturalWidth, naturalHeight);

  const fitted = getContainRect(
    naturalWidth,
    naturalHeight,
    stickerLayer.clientWidth,
    stickerLayer.clientHeight,
  );

  ctx.drawImage(previewImage, 0, 0, naturalWidth, naturalHeight);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  state.stickers.forEach((sticker) => {
    const xInStage = sticker.x;
    const yInStage = sticker.y;
    if (
      xInStage < fitted.x || xInStage > fitted.x + fitted.width ||
      yInStage < fitted.y || yInStage > fitted.y + fitted.height
    ) {
      return;
    }

    const scaleX = naturalWidth / fitted.width;
    const scaleY = naturalHeight / fitted.height;
    const exportX = (xInStage - fitted.x) * scaleX;
    const exportY = (yInStage - fitted.y) * scaleY;
    const exportSize = sticker.size * ((scaleX + scaleY) / 2);

    ctx.save();
    ctx.translate(exportX, exportY);
    ctx.rotate((sticker.rotation * Math.PI) / 180);
    ctx.globalAlpha = sticker.opacity;
    ctx.font = `${exportSize}px Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif`;
    ctx.fillText(sticker.emoji, 0, 0);
    ctx.restore();
  });

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `emoji-decor-${Date.now()}.png`;
  link.click();
  showToast('꾸민 이미지를 저장했어요.');
}

function getContainRect(imgW, imgH, boxW, boxH) {
  const imageRatio = imgW / imgH;
  const boxRatio = boxW / boxH;
  let width, height, x, y;

  if (imageRatio > boxRatio) {
    width = boxW;
    height = boxW / imageRatio;
    x = 0;
    y = (boxH - height) / 2;
  } else {
    height = boxH;
    width = boxH * imageRatio;
    x = (boxW - width) / 2;
    y = 0;
  }

  return { x, y, width, height };
}

function unique(array) {
  return [...new Set(array)];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function showToast(message) {
  const prev = document.querySelector('.toast');
  if (prev) prev.remove();
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 1800);
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.error('Service worker registration failed', error);
    });
  }
}

init();
