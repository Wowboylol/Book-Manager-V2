import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { map } from 'rxjs';

import { environment } from 'src/environments/environment';

interface ImageChestUploadResponse {
	data: {
		images: Array<{
			position: number;
			link: string;
		}>;
	};
}

@Injectable({ providedIn: 'root' })
export class BookCoverUploadService 
{
	constructor(
		private http: HttpClient
	) { }

	uploadImage(image: File) {
		const formData = new FormData();
		formData.append('images[]', image, image.name);

		return this.http.post<ImageChestUploadResponse>(
			environment.tmpImageChestEndpoint,
			formData,
			{
				headers: new HttpHeaders({
					Authorization: `Bearer ${environment.tmpImageChestApiKey}`
				})
			}
		)
		.pipe(
			map(response => response.data.images.reduce(
				(latest, image) => image.position > latest.position ? image : latest
			).link)
		)
	}
}
