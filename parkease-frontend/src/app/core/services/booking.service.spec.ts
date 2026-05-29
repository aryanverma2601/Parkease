import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { BookingService } from './booking.service';
import { environment } from '../../../environments/environment';
import { Booking } from '../models';

describe('BookingService', () => {
  let service: BookingService;
  let http: HttpTestingController;
  const api = `${environment.apiUrl}/bookings`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [BookingService]
    });
    service = TestBed.inject(BookingService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const sample: Booking = {
    bookingId: 1, userId: 1, lotId: 1, spotId: 1,
    bookingType: 'PRE_BOOKING',
    startTime: '2026-04-25T10:00:00',
    endTime: '2026-04-25T12:00:00'
  };

  it('create() should POST booking', () => {
    service.create(sample).subscribe();
    const req = http.expectOne(api);
    expect(req.request.method).toBe('POST');
    req.flush(sample);
  });

  it('getByUser() should GET /bookings/user/:id', () => {
    service.getByUser(1).subscribe();
    http.expectOne(`${api}/user/1`).flush([sample]);
  });

  it('checkIn() should PUT /bookings/:id/checkin', () => {
    service.checkIn(1).subscribe();
    const req = http.expectOne(`${api}/1/checkin`);
    expect(req.request.method).toBe('PUT');
    req.flush(sample);
  });

  it('checkOut() should PUT /bookings/:id/checkout', () => {
    service.checkOut(1).subscribe();
    const req = http.expectOne(`${api}/1/checkout`);
    req.flush({ ...sample, totalAmount: 100 });
  });

  it('cancel() should PUT /bookings/:id/cancel', () => {
    service.cancel(1).subscribe();
    const req = http.expectOne(`${api}/1/cancel`);
    req.flush({});
  });

  it('extend() should PUT new endTime payload', () => {
    service.extend(1, '2026-04-25T14:00:00').subscribe();
    const req = http.expectOne(`${api}/1/extend`);
    expect(req.request.body).toEqual({ newEndTime: '2026-04-25T14:00:00' });
    req.flush(sample);
  });
});
