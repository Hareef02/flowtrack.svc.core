import { Component, EventEmitter, Output } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Role } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-workflow-builder',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './workflow-builder.component.html',
  styleUrl: './workflow-builder.component.css'
})
export class WorkflowBuilderComponent {
  @Output() readonly created = new EventEmitter<void>();

  readonly roles: Role[] = ['Manager', 'HR', 'Admin', 'Employee'];
  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    steps: this.fb.array([this.stepGroup()])
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: ApiService,
    private readonly toast: ToastService
  ) {}

  get steps() {
    return this.form.controls.steps as FormArray;
  }

  addStep() {
    this.steps.push(this.stepGroup());
  }

  removeStep(index: number) {
    this.steps.removeAt(index);
  }

  submit() {
    if (this.form.invalid) {
      return;
    }

    this.api.createWorkflow(this.form.getRawValue()).subscribe({
      next: () => {
        this.toast.success('Workflow created successfully.');
        this.steps.clear();
        this.addStep();
        this.form.controls.name.setValue('');
        this.form.controls.description.setValue('');
        this.created.emit();
      },
      error: (error) => this.toast.error(error.error?.message ?? 'Unable to create workflow.')
    });
  }

  private stepGroup() {
    return this.fb.nonNullable.group({
      name: ['', Validators.required],
      approverRole: ['Manager' as Role, Validators.required]
    });
  }
}
