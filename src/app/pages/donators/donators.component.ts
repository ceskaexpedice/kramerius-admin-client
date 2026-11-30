import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { DurationPipe } from 'src/app/pipes/duration.pipe';
import { SelectionModel } from '@angular/cdk/collections';

@Component({
  selector: 'app-donators',
    imports: [CommonModule, RouterModule, TranslateModule, FormsModule,
        MatCardModule, MatButtonModule, MatIconModule, MatDatepickerModule, MatProgressBarModule,
        MatTooltipModule, MatTabsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTableModule,
        MatCheckboxModule, MatPaginatorModule, DurationPipe, MatDividerModule],
  templateUrl: './donators.component.html',
  styleUrl: './donators.component.scss',
})
export class DonatorsComponent {

  loading = signal<boolean>(false);

  donators: any[];

  displayedColumns = ['id', 'name', 'action'];

  selection = new SelectionModel<any>(true, []);


  errorMessage: string;
  errorState: boolean = false;

  reload() {

  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.donators.length;
    return numSelected === numRows;
  }



  masterToggle() {
    let b = this.isAllSelected();
    this.isAllSelected() ?
        this.selection.clear() :
        this.donators.forEach(row => {
          console.log("row >" +row);
          this.selection.select(row)
        });
  }

}
