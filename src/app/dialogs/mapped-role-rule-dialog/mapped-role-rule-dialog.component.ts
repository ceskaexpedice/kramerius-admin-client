import { Component, Inject, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslateModule } from '@ngx-translate/core';
import { AdminApiService } from 'src/app/services/admin-api.service';

@Component({
  imports: [MatDialogModule, MatButtonModule, MatProgressBarModule, TranslateModule],
  selector: 'app-mapped-role-rule-dialog',
  templateUrl: './mapped-role-rule-dialog.component.html',
  styleUrls: ['./mapped-role-rule-dialog.component.scss']
})
export class MappedRoleRuleDialogComponent implements OnInit {
  state: 'loading' | 'success' | 'notFound' | 'error' = 'loading';
  ruleJson = '';

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { ruleName: string },
    public dialogRef: MatDialogRef<MappedRoleRuleDialogComponent>,
    private api: AdminApiService
  ) { }

  ngOnInit(): void {
    this.api.getAuthMappingRules().subscribe({
      next: (response: any) => {
        try {
          const mapping = typeof response === 'string' ? JSON.parse(response) : response;
          const rule = Array.isArray(mapping?.rules)
            ? mapping.rules.find((candidate: any) => candidate?.name === this.data.ruleName)
            : undefined;
          if (!rule) {
            this.state = 'notFound';
            return;
          }
          this.ruleJson = JSON.stringify(rule, null, 2);
          this.state = 'success';
        } catch {
          this.state = 'error';
        }
      },
      error: (_error: HttpErrorResponse) => this.state = 'error'
    });
  }
}
