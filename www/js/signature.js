// Elektron imzo moduli: Ekranda chizish + Galereyadan rasm yuklab oq fonini shaffof qilish
class SignaturePadManager {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext("2d");
        this.isDrawing = false;
        this.hasSignature = false;
        this.setupCanvas();
        this.bindEvents();
    }

    setupCanvas() {
        this.ctx.strokeStyle = "#0f172a"; // To'q ko'k-qora ruchka rangi
        this.ctx.lineWidth = 2.6;
        this.ctx.lineCap = "round";
        this.ctx.lineJoin = "round";
    }

    getPos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }

    bindEvents() {
        const start = (e) => {
            e.preventDefault();
            this.isDrawing = true;
            this.hasSignature = true;
            const pos = this.getPos(e);
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x, pos.y);
        };

        const move = (e) => {
            if (!this.isDrawing) return;
            e.preventDefault();
            const pos = this.getPos(e);
            this.ctx.lineTo(pos.x, pos.y);
            this.ctx.stroke();
        };

        const end = () => {
            this.isDrawing = false;
        };

        this.canvas.addEventListener("mousedown", start);
        this.canvas.addEventListener("mousemove", move);
        window.addEventListener("mouseup", end);

        this.canvas.addEventListener("touchstart", start, { passive: false });
        this.canvas.addEventListener("touchmove", move, { passive: false });
        window.addEventListener("touchend", end);
    }

    clear() {
        if (!this.ctx) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.hasSignature = false;
    }

    // Galereyadan yuklangan imzo rasmining oq/kulrang fonini shaffof qilish
    loadFromImageFile(file, callback) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                this.clear();
                // Rasmni canvas o'lchamiga proporsional moslash
                const ratio = Math.min(this.canvas.width / img.width, this.canvas.height / img.height) * 0.85;
                const w = img.width * ratio;
                const h = img.height * ratio;
                const x = (this.canvas.width - w) / 2;
                const y = (this.canvas.height - h) / 2;

                this.ctx.drawImage(img, x, y, w, h);

                // Oq fon piksellarini shaffof (alpha = 0) qilish
                const imgData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
                const data = imgData.data;
                for (let i = 0; i < data.length; i += 4) {
                    const r = data[i], g = data[i + 1], b = data[i + 2];
                    if (r > 195 && g > 195 && b > 195) {
                        data[i + 3] = 0; // Fonni shaffof qilish
                    } else {
                        // Imzo chizig'ini to'q ko'k siyoh rangiga keltirish
                        data[i] = 15;
                        data[i + 1] = 23;
                        data[i + 2] = 42;
                    }
                }
                this.ctx.putImageData(imgData, 0, 0);
                this.hasSignature = true;
                if (callback) callback(this.toDataURL());
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }

    toDataURL() {
        return this.hasSignature ? this.canvas.toDataURL("image/png") : null;
    }
}
