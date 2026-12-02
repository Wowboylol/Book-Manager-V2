import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';

import { BookCoverUploadService } from './book-cover-upload.service';

describe('BookCoverUploadService', () => {
	let service: BookCoverUploadService;
	let httpTestingController: HttpTestingController;

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [HttpClientTestingModule]
		});
		service = TestBed.inject(BookCoverUploadService);
		httpTestingController = TestBed.inject(HttpTestingController);
  	});

	it('should create the book cover upload service', () => {
		expect(service).toBeTruthy();
	});

	it('should upload the image and return the link with the highest position', () => {
		let uploadedImageUrl: string;
		const image = new File(['image content'], 'cover.png', { type: 'image/png' });

		service.uploadImage(image).subscribe(url => uploadedImageUrl = url);

		const request = httpTestingController.expectOne(environment.tmpImageChestEndpoint);
		expect(request.request.method).toBe('POST');
		expect(request.request.headers.get('Authorization')).toBe(`Bearer ${environment.tmpImageChestApiKey}`);
		expect(request.request.body instanceof FormData).toBeTrue();
		const uploadedFile = request.request.body.get('images[]') as File;
		expect(uploadedFile.name).toBe(image.name);
		expect(uploadedFile.type).toBe(image.type);

		request.flush({
			data: {
				images: [
				{ position: 2, link: 'https://example.com/second.png' },
				{ position: 1, link: 'https://example.com/first.png' },
				{ position: 3, link: 'https://example.com/latest.png' }
				]
			}
		});
		expect(uploadedImageUrl).toBe('https://example.com/latest.png');
	});
});
