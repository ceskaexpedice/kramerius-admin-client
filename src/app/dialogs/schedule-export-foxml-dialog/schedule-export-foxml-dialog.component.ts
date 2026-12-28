import { Component, Inject, Optional } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslateModule } from '@ngx-translate/core';
import { AdminApiService } from 'src/app/services/admin-api.service';

@Component({
  imports: [TranslateModule, FormsModule, MatDialogModule, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatProgressBarModule],
  selector: 'app-schedule-export-foxml-dialog',
  templateUrl: './schedule-export-foxml-dialog.component.html'
})
export class ScheduleExportFoxmlDialogComponent {
  inProgress = false;
  pid = '';
  fullParents = false;
  publishDownload = false;

  constructor(
    public dialogRef: MatDialogRef<ScheduleExportFoxmlDialogComponent>,
    private adminApi: AdminApiService,
    @Optional() @Inject(MAT_DIALOG_DATA) data: { pid?: string } | null
  ) {
    this.pid = data?.pid ?? '';
  }

  schedule(): void {
    this.inProgress = true;
    this.adminApi.scheduleProcess({
      defid: 'export_foxml_tree',
      params: { pid: this.pid.trim(), fullParents: this.fullParents, publishDownload: this.publishDownload }
    }).subscribe({
      next: () => this.dialogRef.close('scheduled'),
      error: error => {
        console.error(error);
        this.dialogRef.close('error');
      }
    });
  }
}
