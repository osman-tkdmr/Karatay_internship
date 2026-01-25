class OCRApp {
    constructor() {
        this.initElements();
        this.initEventListeners();
        this.checkServerStatus();
        this.selectedFile = null;
    }

    initElements() {
        this.elements = {
            uploadArea: document.getElementById('uploadArea'),
            fileInput: document.getElementById('fileInput'),
            previewSection: document.getElementById('previewSection'),
            imagePreview: document.getElementById('imagePreview'),
            removeBtn: document.getElementById('removeBtn'),
            promptInput: document.getElementById('promptInput'),
            processBtn: document.getElementById('processBtn'),
            btnText: document.getElementById('btnText'),
            spinner: document.getElementById('spinner'),
            resultSection: document.getElementById('resultSection'),
            resultContent: document.getElementById('resultContent'),
            copyBtn: document.getElementById('copyBtn'),
            statusIndicator: document.getElementById('statusIndicator'),
            statusText: document.getElementById('statusText')
        };
    }

    initEventListeners() {
        // Dosya yükleme
        this.elements.uploadArea.addEventListener('click', () => {
            this.elements.fileInput.click();
        });

        this.elements.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFile(e.target.files[0]);
            }
        });

        // Drag & Drop
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            this.elements.uploadArea.addEventListener(eventName, this.preventDefaults, false);
            document.body.addEventListener(eventName, this.preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            this.elements.uploadArea.addEventListener(eventName, () => {
                this.elements.uploadArea.classList.add('drag-over');
            });
        });

        ['dragleave', 'drop'].forEach(eventName => {
            this.elements.uploadArea.addEventListener(eventName, () => {
                this.elements.uploadArea.classList.remove('drag-over');
            });
        });

        this.elements.uploadArea.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files.length > 0) {
                this.handleFile(files[0]);
            }
        });

        // Dosya kaldırma
        this.elements.removeBtn.addEventListener('click', () => {
            this.removeFile();
        });

        // OCR işlemi
        this.elements.processBtn.addEventListener('click', () => {
            this.processOCR();
        });

        // Kopyalama
        this.elements.copyBtn.addEventListener('click', () => {
            this.copyResult();
        });

        // Prompt değişikliği
        this.elements.promptInput.addEventListener('input', () => {
            this.updateProcessButton();
        });
    }

    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    async checkServerStatus() {
        try {
            const response = await fetch('/api/health');
            const data = await response.json();
            
            if (data.status === 'healthy') {
                this.setServerStatus(true);
            } else {
                this.setServerStatus(false);
                setTimeout(() => this.checkServerStatus(), 5000);
            }
        } catch (error) {
            this.setServerStatus(false);
            setTimeout(() => this.checkServerStatus(), 5000);
        }
    }

    setServerStatus(online) {
        if (online) {
            this.elements.statusIndicator.className = 'status-indicator online';
            this.elements.statusText.textContent = 'Sunucu Hazır';
        } else {
            this.elements.statusIndicator.className = 'status-indicator offline';
            this.elements.statusText.textContent = 'Model Yükleniyor...';
        }
        this.updateProcessButton();
    }

    handleFile(file) {
        if (!file.type.startsWith('image/')) {
            this.showToast('Lütfen bir resim dosyası seçin', 'error');
            return;
        }

        this.selectedFile = file;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            this.elements.imagePreview.src = e.target.result;
            this.showPreview();
        };
        reader.readAsDataURL(file);
    }

    showPreview() {
        this.elements.uploadArea.style.display = 'none';
        this.elements.previewSection.style.display = 'block';
        this.elements.previewSection.classList.add('fade-in');
        this.updateProcessButton();
    }

    removeFile() {
        this.selectedFile = null;
        this.elements.fileInput.value = '';
        this.elements.uploadArea.style.display = 'block';
        this.elements.previewSection.style.display = 'none';
        this.elements.resultSection.style.display = 'none';
        this.updateProcessButton();
    }

    updateProcessButton() {
        const hasFile = this.selectedFile !== null;
        const hasPrompt = this.elements.promptInput.value.trim().length > 0;
        const serverOnline = this.elements.statusIndicator.classList.contains('online');
        
        this.elements.processBtn.disabled = !hasFile || !hasPrompt || !serverOnline;
    }

    async processOCR() {
        if (!this.selectedFile) return;

        this.setLoading(true);
        
        const formData = new FormData();
        formData.append('file', this.selectedFile);
        formData.append('prompt', this.elements.promptInput.value);

        try {
            const response = await fetch('/api/ocr', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'İşlem başarısız oldu');
            }

            const result = await response.json();
            this.displayResult(result.text);
            this.showToast('OCR işlemi başarıyla tamamlandı', 'success');
        } catch (error) {
            console.error('OCR hatası:', error);
            this.showToast(error.message || 'Bir hata oluştu', 'error');
        } finally {
            this.setLoading(false);
        }
    }

    setLoading(loading) {
        if (loading) {
            this.elements.processBtn.classList.add('loading');
            this.elements.btnText.textContent = 'İşleniyor...';
            this.elements.processBtn.disabled = true;
        } else {
            this.elements.processBtn.classList.remove('loading');
            this.elements.btnText.textContent = 'OCR İşlemini Başlat';
            this.updateProcessButton();
        }
    }

    displayResult(text) {
        this.elements.resultContent.textContent = text;
        this.elements.resultSection.style.display = 'block';
        this.elements.resultSection.classList.add('fade-in');
        this.elements.resultSection.scrollIntoView({ behavior: 'smooth' });
    }

    async copyResult() {
        const text = this.elements.resultContent.textContent;
        
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Metin panoya kopyalandı', 'success');
        } catch (error) {
            console.error('Kopyalama hatası:', error);
            this.showToast('Kopyalama başarısız oldu', 'error');
        }
    }

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' 
            ? '<svg class="toast-icon" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/></svg>'
            : '<svg class="toast-icon" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/></svg>';
        
        toast.innerHTML = `${icon}<span>${message}</span>`;
        document.body.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 10);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Uygulamayı başlat
document.addEventListener('DOMContentLoaded', () => {
    new OCRApp();
});