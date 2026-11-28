import {Component, input} from '@angular/core';
import {DatePipe} from '@angular/common';
import {PlayerTrophyItem} from '../../api/dto/player-trophy-item';

@Component({
  selector: 'tq-player-trophy-card',
  imports: [DatePipe],
  templateUrl: './player-trophy-card.component.html',
  styleUrl: './player-trophy-card.component.scss',
})
export class PlayerTrophyCardComponent {
  readonly trophy = input.required<PlayerTrophyItem>();
}
