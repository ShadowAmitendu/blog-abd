import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';
import { SiteConfigService } from '../../core/services/site-config.service';

@Component({
  selector: 'app-privacy',
  imports: [CommonModule],
  templateUrl: './privacy.html',
  styleUrl: './privacy.css',
})
export class Privacy {
  readonly siteName = environment.siteName;
  private siteConfig = inject(SiteConfigService);
  config = this.siteConfig.config;
}
