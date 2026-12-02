import { AfterContentInit, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Params, Router, RouterModule } from '@angular/router';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { Book } from 'src/app/shared/models/book.model';
import { BookService } from '../../shared/services/book.service';
import { TagService } from '../../shared/services/tag.service';
import { Tag } from 'src/app/shared/models/tag.model';
import { CollectionService } from 'src/app/shared/services/collection.service';
import { Collection } from 'src/app/shared/models/collection.model';
import { DropdownDirective } from 'src/app/shared/directives/dropdown.directive';
import { BookCoverUploadService } from 'src/app/shared/services/book-cover-upload.service';
import { LoadingSpinnerComponent } from 'src/app/shared/components/loading-spinner/loading-spinner.component';

@Component({
	selector: 'app-book-edit',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule, RouterModule, DropdownDirective, LoadingSpinnerComponent],
	templateUrl: './book-edit.component.html',
	styleUrls: ['./book-edit.component.css']
})
export class BookEditComponent implements OnInit, AfterContentInit 
{
	// Overlay data
	overlayResolve: (value?: string | PromiseLike<string>) => void;
	overlayTitle = new Promise<string>((resolve, reject) => {
		this.overlayResolve = resolve;
	});
	
	// Component data
	readonly placeholderPath = 'assets/images/book-placeholder.png';
	editMode: boolean = false;
	book: Book;
	bookForm: FormGroup
	imagePreview: string = this.placeholderPath;
	isUploadingImage: boolean = false;
	tagSearchDescription: string = null;

	constructor(
		private route: ActivatedRoute, 
		private bookService: BookService, 
		private tagService: TagService, 
		private uploadImageService: BookCoverUploadService,
		private router: Router, 
		private collectionService: CollectionService
	) { }
	
	ngOnInit(): void { 
		this.route.params.subscribe(
			(params: Params) => {
				this.editMode = params['id'] != null;
				this.book = this.editMode ? this.bookService.getBookById(+params['id']) : null;
				this.overlayResolve(this.editMode ? 'Edit Book' : 'Add Book');
				this.initForm();
			}
		);
	}

	ngAfterContentInit(): void {
		this.imagePreview = this.editMode ? this.book.imagePath : this.imagePreview;
	}

	get tagControls() {
		return (<FormArray>this.bookForm.get('tags')).controls;
	}

	get allTags(): Tag[] {
		return this.tagService.getAllTags();
	}

	get allCollections(): Collection[] {
		return this.collectionService.getAllCollections();
	}

	onAddTag(): void {
		(<FormArray>this.bookForm.get('tags')).push(
			new FormGroup({ 'name': new FormControl(null, Validators.required) })
		);
	}

	onSubmit(): void {
		// Create a new book object with info that must exist for both adding and updating a book
		const newBook = new Book(
			-1,
			this.bookForm.value['name'].trim(),
			this.bookForm.value['description'],
			this.bookForm.value['link'].trim(),
			this.bookForm.value['imagePath'].trim(),
			this.bookForm.value['rating'],
			null, null,
			this.bookForm.value['tags'].map(tag => tag['name']?.toLowerCase()),
			this.bookForm.value['collection']
		)

		if(this.editMode) {
			// Copy the ID and date created from the old book since we are updating it
			newBook.id = this.book.id;
			newBook.dateCreated = this.book.dateCreated;

			// Update the book and tags
			this.book.tags.filter(tag => !newBook.tags.includes(tag)).forEach(tag => this.tagService.removeTag(tag));
			newBook.tags.filter(tag => !this.book.tags.includes(tag)).forEach(tag => this.tagService.addTag(tag));
			this.bookService.updateBook(newBook);

			// Update the collection
			this.collectionService.removeCollection(this.book.collection);
			if(newBook.collection && newBook.collection !== 'None') {
				this.collectionService.addCollection(newBook.collection);
			}
		}
		else {
			// Add the book and tags
			newBook.tags.forEach(tag => this.tagService.addTag(tag));
			this.bookService.addBook(newBook);

			// Add collection if it isn't null or 'None'
			if(newBook.collection && newBook.collection !== 'None') {
				this.collectionService.addCollection(newBook.collection);
			}
		}
		this.router.navigate(['../'], { relativeTo: this.route });
	}

	onDeleteTag(index: number): void {
		(<FormArray>this.bookForm.get('tags')).removeAt(index);
	}

	onClearImage(): void {
		this.bookForm.get('imagePath')?.setValue('');
		this.imagePreview = this.placeholderPath;
	}

	onImagePathBlur(): void {
		const imagePathControl = this.bookForm.get('imagePath');
		this.imagePreview = imagePathControl?.invalid
			? this.placeholderPath
			: imagePathControl?.value;
	}

	onImageError(): void {
		this.imagePreview = this.placeholderPath;
	}

	onInsertTag(index: number): void {
		(<FormArray>this.bookForm.get('tags')).insert(
			index, 
			new FormGroup({ 'name': new FormControl(null, Validators.required) })
		);
	}

	private initForm(): void {
		let tagFormArray = new FormArray([]);

		if (this.editMode && this.book.tags) {
			for (let tag of this.book.tags) {
				tagFormArray.push(
					new FormGroup({ 'name': new FormControl(tag, Validators.required) })
				);
			}
		}

		this.bookForm = new FormGroup({
			'name': new FormControl(
				this.editMode ? this.book.name : null,
				Validators.required
			),
			'imagePath': new FormControl(
				this.editMode ? this.book.imagePath : null,
				Validators.required
			),
			'link': new FormControl(
				this.editMode ? this.book.link : null,
				Validators.required
			),
			'rating': new FormControl(
				this.editMode ? this.book.rating : null,
				[Validators.required, Validators.min(0), Validators.max(5)]
			),
			'collection': new FormControl(
				this.editMode ? this.book.collection : null
			),
			'description': new FormControl(
				this.editMode ? this.book.description : null,
				Validators.required
			),
			'tags': tagFormArray
		});
	}

	onSearchTagDescription(name: string): void {
		if(name) {
			this.tagSearchDescription = this.tagService.getTagByName(name)?.description
		}
		else {
			this.tagSearchDescription = null;
		}
	}

	onImageFileSelected(event: Event): void {
		if(!(event.target instanceof HTMLInputElement)) {
			return;
		}

		const image = event.target.files?.[0];
		if(!image) {
			return;
		}

		this.isUploadingImage = true;
		this.uploadImageService.uploadImage(image)
			.pipe(finalize(() => this.isUploadingImage = false))
			.subscribe({
				next: imageUrl => {
					this.imagePreview = imageUrl;
					this.bookForm.patchValue({ imagePath: imageUrl });
				},
				error: error => console.error('Failed to upload book cover:', error)
			});
	}
}
