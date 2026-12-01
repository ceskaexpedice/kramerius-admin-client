import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslateModule } from '@ngx-translate/core';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AdminApiService } from 'src/app/services/admin-api.service';
import { MatDialog } from '@angular/material/dialog';
import { KeycloakUserIpLocationDialogComponent } from 'src/app/dialogs/keycloak-user-ip-location-dialog/keycloak-user-ip-location-dialog.component';
import { MappedRoleRuleDialogComponent } from 'src/app/dialogs/mapped-role-rule-dialog/mapped-role-rule-dialog.component';
import { AppSettings } from 'src/app/services/app-settings';
import { SimpleDialogData } from 'src/app/dialogs/simple-dialog/simple-dialog';
import { SimpleDialogComponent } from 'src/app/dialogs/simple-dialog/simple-dialog.component';
import { UIService } from 'src/app/services/ui.service';

@Component({
  selector: 'app-keycloak-users',
  imports: [DatePipe, FormsModule, TranslateModule, MatTableModule, MatPaginatorModule, MatFormFieldModule, MatInputModule, MatSelectModule,
            MatButtonModule, MatCheckboxModule, MatIconModule, MatTooltipModule, MatCardModule, MatProgressBarModule],
  templateUrl: './keycloak-users.component.html',
  styleUrls: ['./keycloak-users.component.scss']
})
export class KeycloakUsersComponent implements OnInit {

  columns: string[] = [];
  pageSizes = [20, 50, 100];

  users: any[] = [];
  tableRows: { kind: 'user' | 'detail'; user: any }[] = [];
  search = '';
  recentLoginOnly = false;
  lastLoginWithinMinutes = 5;
  inactiveOnly = false;
  inactiveSince = KeycloakUsersComponent.isoDate(new Date(new Date().setFullYear(new Date().getFullYear() - 1)));
  maxInactiveSince = KeycloakUsersComponent.isoDate(new Date());
  selected = new Map<string, any>();
  deleting = false;
  first = 0;
  pageSize = 20;
  hasMore = false;
  state: 'loading' | 'success' | 'error' = 'loading';
  errorMessage: string;
  expandedUser: any = null;
  expandedDetails: any = null;
  detailState: 'loading' | 'success' | 'error' | null = null;
  userFolders: any[] = [];
  foldersState: 'loading' | 'success' | 'error' | null = null;

  isUserRow = (_: number, row: { kind: 'user' | 'detail' }) => row.kind === 'user';
  isExpandedUserRow = (_: number, row: { kind: 'user' | 'detail' }) => row.kind === 'detail';

  constructor(private api: AdminApiService, private dialog: MatDialog, public appSettings: AppSettings, private ui: UIService) {}

  ngOnInit() {
    this.updateColumns();
    this.load();
  }

  onSearch() {
    if (this.isSearchDisabled) return;
    this.first = 0;
    this.load();
  }

  onRecentLoginToggle(): void {
    if (this.recentLoginOnly) this.inactiveOnly = false;
    this.updateColumns();
    this.onSearch();
  }

  onInactiveToggle(): void {
    if (this.inactiveOnly) this.recentLoginOnly = false;
    this.updateColumns();
    this.onSearch();
  }

  get isSearchDisabled(): boolean {
    if (this.recentLoginOnly && (!Number.isInteger(this.lastLoginWithinMinutes) || this.lastLoginWithinMinutes < 1)) return true;
    return this.inactiveOnly && (!this.inactiveSince || this.inactiveSince >= this.maxInactiveSince);
  }

  onPageChanged(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.first = event.pageIndex * event.pageSize;
    this.load();
  }

  load() {
    this.state = 'loading';
    const lastLoginWithinMinutes = this.recentLoginOnly ? this.lastLoginWithinMinutes : undefined;
    const inactiveSince = this.inactiveOnly ? this.inactiveSince : undefined;
    this.api.searchKeycloakUsers(this.search, this.first, this.pageSize, lastLoginWithinMinutes, inactiveSince).subscribe({
      next: (res: any) => {
        this.users = res.users || [];
        this.expandedUser = null;
        this.expandedDetails = null;
        this.detailState = null;
        this.userFolders = [];
        this.foldersState = null;
        this.rebuildTableRows();
        this.hasMore = !!res.hasMore;
        this.state = 'success';
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = error.error?.message || error.message;
        this.state = 'error';
      }
    });
  }

  toggleUser(user: any): void {
    if (this.expandedUser === user) {
      this.expandedUser = null;
      this.expandedDetails = null;
      this.detailState = null;
      this.userFolders = [];
      this.foldersState = null;
      this.rebuildTableRows();
      return;
    }

    this.expandedUser = user;
    this.expandedDetails = null;
    this.detailState = 'loading';
    this.userFolders = [];
    this.foldersState = 'loading';
    this.rebuildTableRows();
    this.api.getKeycloakUser(user.id).subscribe({
      next: details => {
        if (this.expandedUser === user) {
          this.expandedDetails = details;
          this.detailState = 'success';
          if (typeof details?.uid === 'string' && details.uid.trim()) {
            this.loadUserFolders(details.uid, user);
          } else {
            this.foldersState = 'error';
          }
        }
      },
      error: () => {
        if (this.expandedUser === user) this.detailState = 'error';
      }
    });
  }

  folderUrl(folderUuid: string): string | null {
    const baseUrl = this.appSettings.userClientBaseUrl?.replace(/\/+$/, '');
    return baseUrl && folderUuid ? `${baseUrl}/folders/${encodeURIComponent(folderUuid)}` : null;
  }

  private loadUserFolders(userId: string, selectedUser: any, offset = 0, loadedFolders: any[] = []): void {
    this.api.foldersForUser(userId, offset).subscribe({
      next: (response: any) => {
        if (this.expandedUser !== selectedUser) return;

        const page = Array.isArray(response?.folders) ? response.folders : [];
        const folders = [...loadedFolders, ...page];
        const total = Number(response?.filteredCount ?? response?.totalCount ?? folders.length);

        if (page.length > 0 && folders.length < total) {
          this.loadUserFolders(userId, selectedUser, offset + page.length, folders);
          return;
        }

        this.userFolders = folders;
        this.foldersState = 'success';
      },
      error: () => {
        if (this.expandedUser === selectedUser) this.foldersState = 'error';
      }
    });
  }

  getAttributes(user: any): [string, unknown][] {
    return Object.entries(user.attributes ?? {});
  }

  getLastLoginTimestamp(user: any): number | null {
    const timestamp = user.lastEvent?.time ?? user.attributes?.lastLogin?.[0];
    if (timestamp === undefined || timestamp === null || timestamp === '') return null;
    const parsed = Number(timestamp);
    return Number.isFinite(parsed) ? parsed : null;
  }

  showIpLocation(ipAddress: string): void {
    this.dialog.open(KeycloakUserIpLocationDialogComponent, {
      width: '480px',
      data: { ipAddress }
    });
  }

  showMappedRoleRule(ruleName: string): void {
    this.dialog.open(MappedRoleRuleDialogComponent, {
      width: '720px',
      data: { ruleName }
    });
  }

  formatAttribute(value: unknown): string {
    if (Array.isArray(value)) return value.map(item => String(item)).join(', ');
    if (value !== null && typeof value === 'object') return JSON.stringify(value);
    return value == null ? '' : String(value);
  }

  isSelected(user: any): boolean {
    return this.selected.has(user.id);
  }

  toggleSelected(user: any): void {
    if (this.selected.has(user.id)) this.selected.delete(user.id);
    else this.selected.set(user.id, user);
  }

  get allOnPageSelected(): boolean {
    return this.users.length > 0 && this.users.every(user => this.selected.has(user.id));
  }

  get someOnPageSelected(): boolean {
    return this.users.some(user => this.selected.has(user.id)) && !this.allOnPageSelected;
  }

  toggleAllOnPage(): void {
    const selectAll = !this.allOnPageSelected;
    this.users.forEach(user => selectAll ? this.selected.set(user.id, user) : this.selected.delete(user.id));
  }

  deleteSelected(): void {
    this.deleteUsers(Array.from(this.selected.values()));
  }

  deleteUsers(users: any[]): void {
    if (!users.length || this.deleting) return;
    const shown = users.slice(0, 20).map(user => user.username).join(', ') + (users.length > 20 ? ', …' : '');
    const data: SimpleDialogData = {
      title: this.ui.getTranslation('sites.access.users.deleteConfirmTitle', { count: users.length }),
      message: this.ui.getTranslation('sites.access.users.deleteConfirmMessage', { count: users.length, users: shown }),
      btn1: { label: this.ui.getTranslation('button.remove'), value: 'yes', color: 'warn' },
      btn2: { label: this.ui.getTranslation('button.no'), value: 'no', color: 'light' }
    };
    this.dialog.open(SimpleDialogComponent, { data, width: '600px', panelClass: 'app-simple-dialog' })
      .afterClosed().subscribe(result => {
        if (result !== 'yes') return;
        this.deleting = true;
        this.api.deleteKeycloakUsers(users.map(user => user.id)).subscribe({
          next: (res: any) => {
            this.deleting = false;
            const results: any[] = res?.results || [];
            results.filter(r => r.status === 'deleted' || r.status === 'deleted_folders_not_detached')
              .forEach(r => this.selected.delete(r.id));
            const failed = results.filter(r => r.status !== 'deleted').length;
            if (failed) {
              this.ui.showErrorSnackBar('sites.access.users.deletePartial', { deleted: res.deleted, failed });
            } else {
              this.ui.showInfoSnackBar('sites.access.users.deleteDone', { deleted: res.deleted });
            }
            this.load();
          },
          error: (error: HttpErrorResponse) => {
            this.deleting = false;
            this.ui.showErrorSnackBar('sites.access.users.deleteError', { message: error.error?.message || error.message });
          }
        });
      });
  }

  private updateColumns(): void {
    this.columns = ['select', 'username', 'name', 'email', 'enabled', 'created'];
    if (this.recentLoginOnly || this.inactiveOnly) this.columns.push('lastLogin');
    this.columns.push('actions');
  }

  private static isoDate(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  get paginatorLength(): number {
    return this.first + this.users.length + (this.hasMore ? 1 : 0);
  }

  private rebuildTableRows(): void {
    this.tableRows = this.users.flatMap(user => this.expandedUser === user
      ? [{ kind: 'user' as const, user }, { kind: 'detail' as const, user }]
      : [{ kind: 'user' as const, user }]);
  }

}
