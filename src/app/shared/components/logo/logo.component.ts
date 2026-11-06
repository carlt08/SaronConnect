import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="logo" [routerLink]="link()" [class.logo--light]="light()" aria-label="SaronConnect home">
      <svg class="logo__mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#2e9e5b" />
        <path d="M9 21 L16 10 L23 21 Z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" />
        <circle cx="16" cy="10" r="3.2" fill="#fff" />
        <circle cx="9" cy="21" r="3.2" fill="#fff" />
        <circle cx="23" cy="21" r="3.2" fill="#fff" />
      </svg>
      <span class="logo__text">Saron<span>Connect</span></span>
    </a>
  `,
  styles: `
    .logo {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      text-decoration: none;
      color: var(--c-navy);
      font-weight: 800;
      font-size: 1.2rem;
      letter-spacing: -0.02em;
    }
    .logo__mark {
      width: 2rem;
      height: 2rem;
    }
    .logo__text span {
      color: var(--c-green);
    }
    .logo--light {
      color: #fff;
    }
    .logo--light .logo__text span {
      color: #7fd6a2;
    }
  `
})
export class LogoComponent {
  readonly link = input('/');
  readonly light = input(false);
}
