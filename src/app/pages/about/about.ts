import { Component, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { SiteConfigService } from '../../core/services/site-config.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { bootstrapGithub, bootstrapLinkedin, bootstrapTwitterX } from '@ng-icons/bootstrap-icons';
import { simpleInstagram, simpleYoutube, simplePeerlist } from '@ng-icons/simple-icons';

@Component({
  selector: 'app-about',
  imports: [NgIcon],
  viewProviders: [provideIcons({ bootstrapGithub, bootstrapLinkedin, bootstrapTwitterX, simpleInstagram, simpleYoutube, simplePeerlist })],
  templateUrl: './about.html',
  styleUrl: './about.css',
})
export class About {
  readonly siteName = environment.siteName;
  readonly socialLinks = environment.socialLinks;
  private siteConfig = inject(SiteConfigService);
  config = this.siteConfig.config;
}
