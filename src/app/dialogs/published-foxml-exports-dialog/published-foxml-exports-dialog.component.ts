import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AdminApiService } from 'src/app/services/admin-api.service';
import { FileDownloadService } from 'src/app/services/file-download';

@Component({
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  selector: 'app-published-foxml-exports-dialog',
  templateUrl: './published-foxml-exports-dialog.component.html'
})
export class PublishedFoxmlExportsDialogComponent implements OnInit {
  archives: any[] = [];
  isLoading = true;
  loadError = false;
  downloadingName = '';

  constructor(
    public dialogRef: MatDialogRef<PublishedFoxmlExportsDialogComponent>,
    private adminApi: AdminApiService,
    private downloadService: FileDownloadService
  ) { }

  ngOnInit(): void {
    this.adminApi.getPublishedFoxmlExports().subscribe({
      next: (response: any) => {
        this.archives = response?.files ?? [];
        this.isLoading = false;
      },
      error: error => {
        console.error(error);
        this.loadError = true;
        this.isLoading = false;
      }
    });
  }

  download(archive: any): void {
    this.downloadingName = archive.name;
    this.adminApi.getPublishedFoxmlExports(true).subscribe({
      next: (response: any) => {
        const publishedArchive = (response?.files ?? []).find((file: any) => file.name === archive.name);
        if (!publishedArchive?.downloadlink) {
          this.loadError = true;
          this.downloadingName = '';
          return;
        }
        this.downloadService.downloadFile(
          this.adminApi.getOutputDownloadLinks(publishedArchive.downloadlink),
          publishedArchive.name
        );
        this.downloadingName = '';
      },
      error: error => {
        console.error(error);
        this.loadError = true;
        this.downloadingName = '';
      }
    });
  }

  modifiedAt(archive: any): string {
    return archive.lastModifiedTime ? new Date(archive.lastModifiedTime).toLocaleString('cs-CZ') : '';
  }
}