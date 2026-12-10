/**
 * Skin Screening API Client
 * Connects React UI to the Express/PyTorch backend for skin condition screening.
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3003';

export const checkModelStatus = async () => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const response = await fetch(`${API_BASE}/api/skin-screening/status`, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      return await response.json();
    }
    return { status: 'error', message: 'Non-200 status from server' };
  } catch (err) {
    return { status: 'network_error', message: err.message };
  }
};

export const screenSkinImage = async (imageFile) => {
  // Client-side file validation
  if (!imageFile) {
    throw new Error('Please select an image file to analyze.');
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!allowedTypes.includes(imageFile.type.toLowerCase())) {
    throw new Error('Unsupported format. Please upload a JPG, PNG, or WebP image.');
  }

  const maxBytes = 10 * 1024 * 1024; // 10MB
  if (imageFile.size > maxBytes) {
    throw new Error('Image exceeds 10MB limit. Please upload a smaller photo.');
  }

  const formData = new FormData();
  formData.append('image', imageFile);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout for model inference

  try {
    const response = await fetch(`${API_BASE}/api/skin-screening/predict`, {
      method: 'POST',
      body: formData,
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `Server error (${response.status})`);
    }

    if (data.status === 'model_unavailable') {
      throw new Error(data.message || 'Trained screening model is currently unavailable.');
    }

    if (data.status === 'error') {
      throw new Error(data.message || 'Screening analysis failed.');
    }

    return data;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. The server took too long to process the image.');
    }
    throw err;
  }
};
