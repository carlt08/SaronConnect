import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../core/config/images.config';
import { DISCOVER_DIRECTORY, HISTORY_TIMELINE } from '../../core/data/discover.data';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SafeImageComponent } from '../../shared/components/safe-image/safe-image.component';

@Component({
  selector: 'app-discover-page',
  imports: [RouterLink, PageHeaderComponent, IconComponent, SafeImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './discover.page.html',
  styleUrl: './discover.page.scss'
})
export class DiscoverPage {
  protected readonly images = IMAGES;
  protected readonly timeline = HISTORY_TIMELINE;
  protected readonly directory = DISCOVER_DIRECTORY;

  protected scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }
}
