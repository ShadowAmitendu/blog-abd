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
  @Input() readTime = '5 min read';
  @Input() authorName = 'Amitendu';
  @Input() authorAvatar = 'https://i.pravatar.cc/150?u=amitendu';
  @Input() coverImage?: string = 'https://images.unsplash.com/photo-1550439062-609e1531270e?q=80&w=2000&auto=format&fit=crop';
}
