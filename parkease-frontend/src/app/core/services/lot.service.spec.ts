import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { LotService } from './lot.service';
import { environment } from '../../../environments/environment';
import { ParkingLot } from '../models';

describe('LotService', () => {
  let service: LotService;
  let http: HttpTestingController;
  const api = `${environment.apiUrl}/lots`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [LotService]
    });
    service = TestBed.inject(LotService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const sampleLot: ParkingLot = {
    lotId: 1, name: 'Central Mall', address: 'MG Road', city: 'Mathura',
    totalSpots: 50, managerId: 2
  };

  it('getAll() should GET /lots', () => {
    service.getAll().subscribe(lots => expect(lots.length).toBe(1));
    const req = http.expectOne(api);
    expect(req.request.method).toBe('GET');
    req.flush([sampleLot]);
  });

  it('getById() should GET /lots/:id', () => {
    service.getById(1).subscribe(l => expect(l.name).toBe('Central Mall'));
    const req = http.expectOne(`${api}/1`);
    req.flush(sampleLot);
  });

  it('getNearby() should pass lat/lng/radius as query params', () => {
    service.getNearby(27.49, 77.67, 5).subscribe();
    const req = http.expectOne(`${api}/nearby?lat=27.49&lng=77.67&radius=5`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('search() should GET /lots/search?q=', () => {
    service.search('mall').subscribe();
    const req = http.expectOne(`${api}/search?q=mall`);
    req.flush([sampleLot]);
  });

  it('create() should POST lot payload', () => {
    service.create(sampleLot).subscribe();
    const req = http.expectOne(api);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(sampleLot);
    req.flush(sampleLot);
  });

  it('approve() should PUT /lots/:id/approve', () => {
    service.approve(1).subscribe();
    const req = http.expectOne(`${api}/1/approve`);
    expect(req.request.method).toBe('PUT');
    req.flush(sampleLot);
  });

  it('delete() should DELETE /lots/:id', () => {
    service.delete(1).subscribe();
    const req = http.expectOne(`${api}/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
