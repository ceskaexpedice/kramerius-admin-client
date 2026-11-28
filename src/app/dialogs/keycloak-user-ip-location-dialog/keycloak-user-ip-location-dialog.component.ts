import { HttpClient } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslateModule } from '@ngx-translate/core';

interface GeoIpResponse {
  success: boolean;
  message?: string;
  country?: string;
  region?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
}

@Component({
  imports: [MatDialogModule, MatButtonModule, MatProgressBarModule, TranslateModule],
  selector: 'app-keycloak-user-ip-location-dialog',
  templateUrl: './keycloak-user-ip-location-dialog.component.html'
})
export class KeycloakUserIpLocationDialogComponent implements OnInit {
  state: 'loading' | 'success' | 'error' | 'unavailable' = 'loading';
  location: GeoIpResponse | null = null;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { ipAddress: string },
    public dialogRef: MatDialogRef<KeycloakUserIpLocationDialogComponent>,
    private http: HttpClient
  ) { }

  ngOnInit(): void {
    if (this.isPrivateIp(this.data.ipAddress)) {
      this.state = 'unavailable';
      return;
    }

    const ip = encodeURIComponent(this.data.ipAddress);
    this.http.get<GeoIpResponse>(`https://ipwho.is/${ip}`, {
      params: { fields: 'success,message,country,region,city,latitude,longitude' }
    }).subscribe({
      next: response => {
        if (response.success) {
          this.location = response;
          this.state = 'success';
        } else {
          this.state = 'error';
        }
      },
      error: () => this.state = 'error'
    });
  }

  get mapUrl(): string | null {
    const latitude = this.location?.latitude;
    const longitude = this.location?.longitude;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=12/${latitude}/${longitude}`;
  }

  private isPrivateIp(ip: string): boolean {
    const octets = ip.split('.').map(Number);
    if (octets.length !== 4 || octets.some(octet => !Number.isInteger(octet) || octet < 0 || octet > 255)) return false;
    const [first, second] = octets;
    return first === 0 || first === 10 || first === 127 ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168) || first >= 224;
  }
}
