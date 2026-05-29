import { Component, ElementRef, ViewChild, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
	selector: 'app-details-editor',
	standalone: true,
	templateUrl: './details-editor.component.html',
	styleUrl: './details-editor.component.css',
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => DetailsEditorComponent),
			multi: true
		}
	]
})
export class DetailsEditorComponent implements ControlValueAccessor {
	@ViewChild('editor', { static: true }) private readonly editor?: ElementRef<HTMLDivElement>;

	disabled = false;
	private readonly onChangeCallbacks: Array<(value: string) => void> = [];
	private onTouched: () => void = () => undefined;

	writeValue(value: string | null): void {
		if (this.editor) {
			this.editor.nativeElement.innerHTML = value ?? '';
		}
	}

	registerOnChange(fn: (value: string) => void): void {
		this.onChangeCallbacks.push(fn);
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this.disabled = isDisabled;
	}

	format(command: string, value?: string) {
		if (this.disabled) {
			return;
		}

		this.editor?.nativeElement.focus();
		document.execCommand(command, false, value);
		this.syncValue();
	}

	applySelection(command: string, value: string) {
		if (value) {
			this.format(command, value);
		}
	}

	addLink() {
		const url = window.prompt('Enter link URL');
		if (url?.trim()) {
			this.format('createLink', url.trim());
		}
	}

	addImage() {
		const url = window.prompt('Enter image URL');
		if (url?.trim()) {
			this.format('insertImage', url.trim());
		}
	}

	syncValue() {
		const html = this.editor?.nativeElement.innerHTML ?? '';
		for (const callback of this.onChangeCallbacks) {
			callback(html);
		}
	}

	markTouched() {
		this.onTouched();
	}
}
