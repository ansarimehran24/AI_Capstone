// Configuration
let GEMINI_API_KEY = localStorage.getItem('geminiApiKey') || "";
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const uploadContent = document.querySelector('.upload-content');
const previewArea = document.getElementById('previewArea');
const imagePreview = document.getElementById('imagePreview');
const analyzeBtn = document.getElementById('analyzeBtn');
const clearBtn = document.getElementById('clearBtn');
const loadingOverlay = document.getElementById('loadingOverlay');
const resultsArea = document.getElementById('resultsArea');
const toast = document.getElementById('toast');

// Views
const tabs = document.querySelectorAll('.tab-btn');
const views = document.querySelectorAll('.view-section');
const galleryCount = document.getElementById('galleryCount');
const galleryGrid = document.getElementById('galleryGrid');
const emptyGalleryMsg = document.getElementById('emptyGalleryMsg');
const clearGalleryBtn = document.getElementById('clearGalleryBtn');

// State
let currentBase64Image = null;
let currentMimeType = null;
let galleryData = JSON.parse(localStorage.getItem('visionaryGallery')) || [];

// Initialization
updateGalleryCount();

// --- Tab Navigation ---
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    if (!tab.dataset.target) return; // Prevent error if it's the Settings button
    
    // Only target actual view tabs for the active class loop
    document.querySelectorAll('.tab-btn[data-target]').forEach(t => t.classList.remove('active'));
    views.forEach(v => v.classList.remove('active'));
    
    tab.classList.add('active');
    document.getElementById(tab.dataset.target).classList.add('active');

    if(tab.dataset.target === 'gallery-view') {
      renderGallery();
    }
  });
});

// --- File Handling (Drag & Drop) ---
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
  dropZone.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
  dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
});

['dragleave', 'drop'].forEach(eventName => {
  dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
});

dropZone.addEventListener('drop', (e) => {
  const dt = e.dataTransfer;
  const file = dt.files[0];
  handleFile(file);
});

fileInput.addEventListener('change', function() {
  handleFile(this.files[0]);
});

function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast("Please upload a valid image file (PNG, JPG, WEBP).");
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const dataUrl = e.target.result;
    imagePreview.src = dataUrl;
    
    // Extract base64 and mime type
    currentMimeType = file.type;
    currentBase64Image = dataUrl.split(',')[1];
    
    // Switch UI States
    uploadContent.classList.add('hidden');
    previewArea.classList.remove('hidden');
    resultsArea.classList.add('hidden');
    dropZone.classList.remove('dragover');
  };
  reader.readAsDataURL(file);
}

clearBtn.addEventListener('click', () => {
  fileInput.value = '';
  currentBase64Image = null;
  imagePreview.src = '';
  previewArea.classList.add('hidden');
  uploadContent.classList.remove('hidden');
  resultsArea.classList.add('hidden');
});

// --- Gemini API Call ---
analyzeBtn.addEventListener('click', async () => {
  if (!currentBase64Image) return;
  if (!GEMINI_API_KEY) {
      showToast("Error: Please set your Gemini API Key in Settings first.");
      document.getElementById('settingsModal').classList.remove('hidden');
      return;
  }

  // Show Loading
  loadingOverlay.classList.remove('hidden');
  resultsArea.classList.add('hidden');
  analyzeBtn.disabled = true;
  dropZone.style.opacity = '0.5';

  const prompt = `
    You are an expert AI image analyst and caption generator. Look at the attached image and return ONLY a valid JSON object matching this structure exactly. No markdown blocks, no other text.

    {
      "category": "<Classify as exactly one: Academic, Social, Event, Professional, Outdoor, Indoor, Objects, Abstract>",
      "tags": ["<tag1>", "<tag2>", "<tag3>", "<tag4>", "<tag5>"],
      "captions": {
        "descriptive": "<A highly accurate, literal 2-sentence description of what is happening>",
        "creative": "<A punchy, engaging caption suitable for an Instagram post, including a couple relevant emojis>",
        "accessibility": "<A comprehensive alt-text description designed solely for screen-readers, describing visual layout and subjects in detail>"
      }
    }
  `;

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: currentMimeType,
                data: currentBase64Image
              }
            }
          ]
        }],
        generationConfig: {
          temperature: 0.4,
          response_mime_type: "application/json"
        }
      })
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error?.message || "API Request Failed");
    }

    const data = await response.json();
    let jsonResult = data.candidates[0].content.parts[0].text;
    
    // Clean up if the model wrapped it in markdown anyway (shouldn't happen with response_mime_type but just in case)
    jsonResult = jsonResult.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    
    const parsedData = JSON.parse(jsonResult);
    
    // Populate Results UI
    populateResults(parsedData);
    
    // Save to Gallery History
    await saveToGallery(parsedData, imagePreview.src);

    // Show Results
    loadingOverlay.classList.add('hidden');
    resultsArea.classList.remove('hidden');
    
    // Scroll to results smoothly
    resultsArea.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (error) {
    console.error("Gemini API Error:", error);
    showToast("Error: " + error.message);
    loadingOverlay.classList.add('hidden');
  } finally {
    analyzeBtn.disabled = false;
    dropZone.style.opacity = '1';
  }
});

function populateResults(data) {
  // Category
  document.getElementById('resCategory').textContent = data.category || "Unclassified";
  
  // Tags
  const tagsContainer = document.getElementById('resTags');
  tagsContainer.innerHTML = '';
  (data.tags || []).forEach(tag => {
    const span = document.createElement('span');
    span.className = 'tag';
    span.textContent = tag;
    tagsContainer.appendChild(span);
  });

  // Captions
  document.getElementById('resDesc').textContent = data.captions.descriptive || "N/A";
  document.getElementById('resCreative').textContent = data.captions.creative || "N/A";
  document.getElementById('resAccess').textContent = data.captions.accessibility || "N/A";
}

// --- Copy to Clipboard ---
document.querySelectorAll('.copy-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const targetId = e.target.getAttribute('data-copy-target');
    const textToCopy = document.getElementById(targetId).textContent;
    
    navigator.clipboard.writeText(textToCopy).then(() => {
      showToast();
    });
  });
});

function showToast(msg = "Copied to clipboard!") {
  toast.textContent = msg;
  toast.classList.add('show');
  toast.classList.remove('hidden');
  setTimeout(() => {
    toast.classList.remove('show');
    toast.classList.add('hidden');
  }, 3000);
}

// --- Local Storage & Gallery ---
function createThumbnail(imageSrc, maxSize = 300) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      if (width > height) {
        if (width > maxSize) { height = Math.floor(height * (maxSize / width)); width = maxSize; }
      } else {
        if (height > maxSize) { width = Math.floor(width * (maxSize / height)); height = maxSize; }
      }
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => resolve(imageSrc);
    img.src = imageSrc;
  });
}

async function saveToGallery(data, imageSrc) {
  try {
    const thumbSrc = await createThumbnail(imageSrc, 400);
    const item = {
      id: Date.now(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      image: thumbSrc,
      category: data.category,
      tags: data.tags,
      previewCaption: data.captions.creative
    };
    
    galleryData.unshift(item);
    
    // Limit to last 20 to save local storage space
    if(galleryData.length > 20) galleryData.pop();
    
    // Safely save to local storage, deleting oldest history if quota exceeded
    while(galleryData.length > 0) {
      try {
        localStorage.setItem('visionaryGallery', JSON.stringify(galleryData));
        break;
      } catch(e) {
        if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.message.includes('quota')) {
          galleryData.pop(); // Remove oldest and try again
        } else {
          throw e; // Break if other error
        }
      }
    }
    updateGalleryCount();
  } catch(err) {
    console.warn("Could not save to history:", err);
  }
}

function updateGalleryCount() {
  galleryCount.textContent = galleryData.length;
}

function renderGallery() {
  galleryGrid.innerHTML = '';
  
  if (galleryData.length === 0) {
    emptyGalleryMsg.classList.remove('hidden');
    return;
  }
  
  emptyGalleryMsg.classList.add('hidden');
  
  galleryData.forEach(item => {
    const card = document.createElement('div');
    card.className = 'gallery-item';
    
    const tagsHTML = (item.tags || []).slice(0, 3).map(tag => `<span class="tag">${tag}</span>`).join('');
    
    card.innerHTML = `
      <img src="${item.image}" alt="Gallery Image" class="gallery-image" loading="lazy">
      <div class="gallery-content">
        <span class="gallery-date">${item.date}</span>
        <h4 class="gallery-category">${item.category}</h4>
        <div class="gallery-tags">${tagsHTML}</div>
        <p class="gallery-preview">"${item.previewCaption}"</p>
      </div>
    `;
    
    galleryGrid.appendChild(card);
  });
}

clearGalleryBtn.addEventListener('click', () => {
  if(confirm("Are you sure you want to clear your caption history?")) {
    galleryData = [];
    localStorage.removeItem('visionaryGallery');
    updateGalleryCount();
    renderGallery();
  }
});

// --- Settings Logic ---
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const apiKeyInput = document.getElementById('apiKeyInput');

settingsBtn.addEventListener('click', () => {
  apiKeyInput.value = GEMINI_API_KEY;
  settingsModal.classList.remove('hidden');
});

closeSettingsBtn.addEventListener('click', () => {
  settingsModal.classList.add('hidden');
});

saveSettingsBtn.addEventListener('click', () => {
  const newKey = apiKeyInput.value.trim();
  if (newKey) {
    GEMINI_API_KEY = newKey;
    localStorage.setItem('geminiApiKey', GEMINI_API_KEY);
    showToast("API Key saved successfully!");
    settingsModal.classList.add('hidden');
  } else {
    showToast("Please enter a valid key");
  }
});
