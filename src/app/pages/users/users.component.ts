import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { KeycloakUsersComponent } from './keycloak-users/keycloak-users.component';
import { UserFoldersComponent } from './user-folders/user-folders.component';

@Component({
  selector: 'app-users',
  imports: [RouterModule, TranslateModule, MatIconModule, MatTabsModule, KeycloakUsersComponent, UserFoldersComponent],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss']
})
export class UsersComponent implements OnInit {
  view: 'users' | 'folders' = 'users';

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.updateViewFromUrl();
  }

  changeView(view: 'users' | 'folders'): void {
    this.view = view;
    this.router.navigate(view === 'folders' ? ['/users/folders'] : ['/users']);
  }

  private updateViewFromUrl(): void {
    this.view = this.router.url.split('?')[0].replace(/\/+$/, '').endsWith('/folders') ? 'folders' : 'users';
  }
}
