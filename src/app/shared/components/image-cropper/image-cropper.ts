import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Interactive circular image cropper modal.
 *
 * Presents a full-screen overlay where the user can drag, zoom,
 * and crop an image into a 400×400 circular avatar. The cropped
 * result is emitted as a JPEG `File` via the `cropped` output.
 *
 * Supports both mouse and touch interactions for mobile use.
 *
 * @example
 * ```html
 * <app-image-cropper
 *   [imageSrc]="base64Image"
 *   (cropped)="onCrop($event)"
 *   (cancelled)="onCancel()"
 * ></app-image-cropper>
 * ```
 */
@Component({
  selector: 'app-image-cropper',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Backdrop -->
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/90 backdrop-blur-sm p-4"
    >
      <div
        class="bg-stone-900 border border-stone-800/70 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        <!-- Header -->
        <div class="p-5 border-b border-stone-800/70">
          <h2 class="text-lg font-sans font-bold text-stone-100 uppercase tracking-widest text-xs">
            Crop Avatar
          </h2>
          <p class="text-stone-500 text-xs mt-1">
            Drag to reposition. Scroll or use slider to zoom.
          </p>
        </div>

        <!-- Crop Area -->
        <div
          class="relative w-full aspect-square bg-stone-950 overflow-hidden cursor-grab active:cursor-grabbing select-none"
          #cropArea
          (mousedown)="onDragStart($event)"
          (mousemove)="onDragMove($event)"
          (mouseup)="onDragEnd()"
          (mouseleave)="onDragEnd()"
          (wheel)="onWheel($event)"
          (touchstart)="onTouchStart($event)"
          (touchmove)="onTouchMove($event)"
          (touchend)="onDragEnd()"
        >
          <!-- The Image -->
          <img
            #imageEl
            [src]="imageSrc"
            (load)="onImageLoad()"
            class="absolute pointer-events-none"
            [style.transform]="
              'translate(' + offsetX() + 'px, ' + offsetY() + 'px) scale(' + zoom() + ')'
            "
            [style.transform-origin]="'center center'"
            draggable="false"
            alt="Crop preview"
          />

          <!-- Dark overlay with circular cutout -->
          <div
            class="absolute inset-0 pointer-events-none"
            style="
            background: radial-gradient(circle at center, transparent 38%, rgba(0,0,0,0.7) 38.5%);
          "
          ></div>

          <!-- Circle guide border -->
          <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div class="w-[76%] aspect-square rounded-full border-2 border-white/30"></div>
          </div>
        </div>

        <!-- Zoom Slider -->
        <div class="px-6 py-4 flex items-center gap-4 border-t border-stone-800/70">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="2"
            stroke="currentColor"
            class="w-4 h-4 text-stone-500 flex-shrink-0"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM13.5 10.5h-6"
            />
          </svg>
          <input
            type="range"
            [min]="0.5"
            [max]="3"
            [step]="0.01"
            [value]="zoom()"
            (input)="onZoomChange($event)"
            class="flex-1 h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
          />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="2"
            stroke="currentColor"
            class="w-4 h-4 text-stone-500 flex-shrink-0"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m3-3h-6"
            />
          </svg>
        </div>

        <!-- Actions -->
        <div class="p-5 border-t border-stone-800/70 flex items-center justify-end gap-3">
          <button
            (click)="onCancel()"
            class="px-5 py-2.5 rounded-lg text-stone-400 hover:text-stone-200 hover:bg-stone-800 transition text-xs font-bold uppercase tracking-widest"
          >
            Cancel
          </button>
          <button
            (click)="cropAndSave()"
            class="px-6 py-2.5 rounded-lg bg-amber-400 text-stone-950 hover:bg-amber-300 transition text-xs font-bold uppercase tracking-widest shadow-lg shadow-amber-400/10"
          >
            Save Avatar
          </button>
        </div>
      </div>
    </div>

    <!-- Hidden canvas for cropping -->
    <canvas #cropCanvas style="display:none"></canvas>
  `,
  styles: [
    `
      input[type='range']::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #fbbf24;
        cursor: pointer;
      }
    `,
  ],
})
export class ImageCropper implements AfterViewInit {
  @Input() imageSrc: string = '';
  @Output() cropped = new EventEmitter<File>();
  @Output() cancelled = new EventEmitter<void>();

  @ViewChild('cropArea') cropAreaRef!: ElementRef<HTMLDivElement>;
  @ViewChild('imageEl') imageRef!: ElementRef<HTMLImageElement>;
  @ViewChild('cropCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  zoom = signal(1);
  offsetX = signal(0);
  offsetY = signal(0);

  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private startOffsetX = 0;
  private startOffsetY = 0;
  private imgNaturalW = 0;
  private imgNaturalH = 0;

  ngAfterViewInit() {}

  onImageLoad() {
    const img = this.imageRef.nativeElement;
    this.imgNaturalW = img.naturalWidth;
    this.imgNaturalH = img.naturalHeight;

    const container = this.cropAreaRef.nativeElement;
    const containerW = container.clientWidth;
    const containerH = container.clientHeight;

    // Fit image to cover the container
    const scaleW = containerW / this.imgNaturalW;
    const scaleH = containerH / this.imgNaturalH;
    const fitScale = Math.max(scaleW, scaleH);

    img.style.width = this.imgNaturalW * fitScale + 'px';
    img.style.height = this.imgNaturalH * fitScale + 'px';

    // Center the image
    const renderedW = this.imgNaturalW * fitScale;
    const renderedH = this.imgNaturalH * fitScale;
    this.offsetX.set((containerW - renderedW) / 2);
    this.offsetY.set((containerH - renderedH) / 2);
    this.zoom.set(1);
  }

  onDragStart(e: MouseEvent) {
    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.startOffsetX = this.offsetX();
    this.startOffsetY = this.offsetY();
  }

  onDragMove(e: MouseEvent) {
    if (!this.isDragging) return;
    this.offsetX.set(this.startOffsetX + (e.clientX - this.dragStartX));
    this.offsetY.set(this.startOffsetY + (e.clientY - this.dragStartY));
  }

  onDragEnd() {
    this.isDragging = false;
  }

  onTouchStart(e: TouchEvent) {
    if (e.touches.length === 1) {
      this.isDragging = true;
      this.dragStartX = e.touches[0].clientX;
      this.dragStartY = e.touches[0].clientY;
      this.startOffsetX = this.offsetX();
      this.startOffsetY = this.offsetY();
    }
  }

  onTouchMove(e: TouchEvent) {
    if (!this.isDragging || e.touches.length !== 1) return;
    e.preventDefault();
    this.offsetX.set(this.startOffsetX + (e.touches[0].clientX - this.dragStartX));
    this.offsetY.set(this.startOffsetY + (e.touches[0].clientY - this.dragStartY));
  }

  onWheel(e: WheelEvent) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    const newZoom = Math.min(3, Math.max(0.5, this.zoom() + delta));
    this.zoom.set(newZoom);
  }

  onZoomChange(e: Event) {
    const val = parseFloat((e.target as HTMLInputElement).value);
    this.zoom.set(val);
  }

  onCancel() {
    this.cancelled.emit();
  }

  cropAndSave() {
    const container = this.cropAreaRef.nativeElement;
    const img = this.imageRef.nativeElement;
    const canvas = this.canvasRef.nativeElement;

    const containerW = container.clientWidth;
    const containerH = container.clientHeight;

    // The crop circle is 76% of container, centered
    const circleSize = containerW * 0.76;
    const circleX = (containerW - circleSize) / 2;
    const circleY = (containerH - circleSize) / 2;

    // Image rendered dimensions (before zoom)
    const renderedW = img.clientWidth;
    const renderedH = img.clientHeight;

    // With zoom applied
    const zoomedW = renderedW * this.zoom();
    const zoomedH = renderedH * this.zoom();

    // The image's top-left in container coords after transform
    const imgLeft = this.offsetX() + (renderedW - zoomedW) / 2;
    const imgTop = this.offsetY() + (renderedH - zoomedH) / 2;

    // Map circle bounds to natural image coords
    const scaleToNatural = this.imgNaturalW / zoomedW;

    const srcX = (circleX - imgLeft) * scaleToNatural;
    const srcY = (circleY - imgTop) * scaleToNatural;
    const srcSize = circleSize * scaleToNatural;

    // Output at 400x400
    const outputSize = 400;
    canvas.width = outputSize;
    canvas.height = outputSize;

    const ctx = canvas.getContext('2d')!;

    // Draw circular clip
    ctx.beginPath();
    ctx.arc(outputSize / 2, outputSize / 2, outputSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    // Draw cropped portion
    ctx.drawImage(img, srcX, srcY, srcSize, srcSize, 0, 0, outputSize, outputSize);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
          this.cropped.emit(file);
        }
      },
      'image/jpeg',
      0.9,
    );
  }
}
