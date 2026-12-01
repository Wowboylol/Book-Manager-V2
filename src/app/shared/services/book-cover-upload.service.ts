import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, tap } from 'rxjs';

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

	uploadImage() {
		return this.http.put<ImageChestUploadResponse>(
			environment.tmpImageChestEndpoint,
			{
				headers: {
					'Authorization': environment.tmpImageChestApiKey
				}
			}
		)
		.pipe(
			tap(response => console.log('Uploaded image:', response)),
			map(response => response.data.images.reduce(
				(latest, image) => image.position > latest.position ? image : latest
			).link)
		)
	}
}
