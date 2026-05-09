import { Component, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { SiteConfigService } from '../../core/services/site-config.service';

@Component({
  selector: 'app-about',
  imports: [],
  templateUrl: './about.html',
  styleUrl: './about.css',
})
export class About {
  readonly siteName = environment.siteName;
  private siteConfig = inject(SiteConfigService);
  config = this.siteConfig.config;
}
