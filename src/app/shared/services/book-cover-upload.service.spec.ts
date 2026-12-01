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

	it('should be created', () => {
		expect(service).toBeTruthy();
	});

	it('should return the link of the image with the highest position', () => {
		let uploadedImageUrl: string;

		service.uploadImage().subscribe(url => uploadedImageUrl = url);

		httpTestingController.expectOne(environment.tmpImageChestEndpoint).flush({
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
