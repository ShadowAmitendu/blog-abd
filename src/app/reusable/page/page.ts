import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-page',
  imports: [CommonModule],
  templateUrl: './page.html',
  styleUrl: './page.css',
})
export class Page {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() tag = '';
  @Input() tagClass = '';
  @Input() date = '';
}
