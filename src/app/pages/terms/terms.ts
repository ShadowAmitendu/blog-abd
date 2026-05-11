import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';
import { SiteConfigService } from '../../core/services/site-config.service';

@Component({
  selector: 'app-terms',
  imports: [CommonModule],
  templateUrl: './terms.html',
  styleUrl: './terms.css',
})
export class Terms {
  readonly siteName = environment.siteName;
  private siteConfig = inject(SiteConfigService);
  config = this.siteConfig.config;
}
