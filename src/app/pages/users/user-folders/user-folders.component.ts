import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslateModule } from '@ngx-translate/core';
import { AdminApiService } from 'src/app/services/admin-api.service';

@Component({
  selector: 'app-user-folders',
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule
  ],
  templateUrl: './user-folders.component.html',
  styleUrls: ['./user-folders.component.scss']
})
export class UserFoldersComponent implements OnInit {
  folders: any[] = [];
  totalFolders = 0;
  usersWithFolders = 0;
  summaryState: 'loading' | 'success' | 'error' = 'loading';

  query = '';
  appliedQuery = '';
  offset = 0;
  pageSize = 20;
  pageSizes = [20, 50, 100, 200];
  filteredCount = 0;
  tableState: 'loading' | 'success' | 'error' = 'loading';

  constructor(private api: AdminApiService) {}

  ngOnInit(): void {
    this.loadSummaryPage(0, []);
    this.loadTablePage();
  }

  search(): void {
    this.appliedQuery = this.query.trim();
    this.offset = 0;
    this.loadTablePage();
  }

  clearSearch(): void {
    this.query = '';
    this.search();
  }

  onPageChanged(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.offset = event.pageIndex * event.pageSize;
    this.loadTablePage();
  }

  private loadSummaryPage(offset: number, loadedFolders: any[]): void {
    this.api.folders(offset, 200).subscribe({
      next: (response: any) => {
        const page = Array.isArray(response?.folders) ? response.folders : [];
        const allFolders = [...loadedFolders, ...page];
        const total = Number(response?.totalCount ?? response?.filteredCount ?? allFolders.length);

        if (page.length > 0 && allFolders.length < total) {
          this.loadSummaryPage(offset + page.length, allFolders);
          return;
        }

        this.totalFolders = total;
        this.usersWithFolders = new Set(
          allFolders.flatMap(folder => (Array.isArray(folder?.users) ? folder.users : [])
            .map((user: any) => user?.userId)
            .filter((userId: unknown): userId is string => typeof userId === 'string' && userId.length > 0))
        ).size;
        this.summaryState = 'success';
      },
      error: () => {
        this.summaryState = 'error';
      }
    });
  }

  private loadTablePage(): void {
    this.tableState = 'loading';
    this.api.folders(this.offset, this.pageSize, this.appliedQuery).subscribe({
      next: (response: any) => {
        this.folders = Array.isArray(response?.folders) ? response.folders : [];
        this.filteredCount = Number(response?.filteredCount ?? this.folders.length);
        this.tableState = 'success';
      },
      error: () => {
        this.folders = [];
        this.filteredCount = 0;
        this.tableState = 'error';
      }
    });
  }
}
