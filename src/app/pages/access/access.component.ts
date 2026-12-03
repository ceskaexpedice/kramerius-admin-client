
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

import { AdminApiService } from 'src/app/services/admin-api.service';
import { LocalStorageService } from 'src/app/services/local-storage.service';
import { RightsComponent } from './rights/rights.component';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { RolesComponent } from './roles/roles.component';
import { LicensesComponent } from './licenses/licenses.component';
import { ParamsComponent } from './params/params.component';
import { UserRoleMappingComponent } from './user-role-mapping/user-role-mapping.component';

@Component({
    imports: [RouterModule, TranslateModule, FormsModule, MatIconModule, MatTabsModule, RightsComponent, RolesComponent, LicensesComponent, ParamsComponent, UserRoleMappingComponent],
    selector: 'app-access',
    templateUrl: './access.component.html',
    styleUrls: ['./access.component.scss']
})
export class AccessComponent implements OnInit {

  view: string;

  constructor(
    private api: AdminApiService, 
    private local: LocalStorageService, 
    private router: Router) {}

  ngOnInit() {
    //this.view = this.local.getStringProperty('access.view');
    const routeView = this.router.url.replace('/access/', '');
    const queryView = this.router.parseUrl(this.router.url).queryParams['tab'];
    if (routeView === 'users' && queryView !== 'user-role-mapping') {
      this.router.navigate(['/users']);
      return;
    }
    if (routeView === 'user-folders') {
      this.router.navigate(['/users/folders']);
      return;
    }
    this.view = queryView === 'user-role-mapping' ? queryView : routeView;
  }

  changeView(view: string) {
    this.view = view;
    this.local.setStringProperty('access.view', view);
    if (view === 'user-role-mapping') {
      this.router.navigate(['/access/user-role-mapping']);
      return;
    }
    this.router.navigate(['/access/', view]);
  }
}
