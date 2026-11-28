import {Component, input, output, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {PlayerImportResponse} from '../../api/dto/player-import-response';

@Component({
  selector: 'tq-player-import-form',
  imports: [RouterLink],
  templateUrl: './player-import-form.component.html',
  styleUrl: './player-import-form.component.scss',
})
export class PlayerImportFormComponent {
  readonly busy = input.required<boolean>();
  readonly result = input.required<PlayerImportResponse | null>();
  readonly error = input.required<string | null>();
  readonly requestImport = output<string>();

  readonly onlineId = signal('');
  private readonly pattern = /^[A-Za-z][A-Za-z0-9_-]{2,15}$/;

  submit(event: Event) {
    event.preventDefault();
    const onlineId = this.onlineId().trim();
    if (!this.busy() && this.pattern.test(onlineId)) {
      this.requestImport.emit(onlineId);
    }
  }
}
