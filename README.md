# Iron Ring

Arcade boxing in the locked Direction 2 Bold Cel-Shaded Cartoon style. Play as Scrap through 20 rivals across four circuits.

## Play

```bash
npm install
npm run dev
```

Open the local URL. Phone touch, keyboard/mouse, and gamepad are supported.

## Controls

| Action | Phone | PC | Gamepad |
|---|---|---|---|
| Dodge left / right | D-pad Left / Right | A/D or arrows | Stick / D-pad |
| Block head | D-pad Up | W / Up | Up or LB |
| Block body | D-pad Down | S / Down | Down |
| Jab | L / R | J/K or mouse | X/B |
| Body blow | Hold Down + L/R | Down + J/K | Down + X/B |
| Combo Super | SUPER | Space / E | RB / Y |
| Pause | Pause button | Esc | Start |

Cardio bars sit under each fighter's HP. Punches, dodges, and body work drain cardio. Cardio recovers as soon as a fighter stops punching, including while idle or holding Up/Down guard (guard recovers a bit slower). Absorbing a hit pauses recovery only for that brief hit. At 0 the fighter is gassed and cannot swing until cardio recovers to about 28%. Body blows sap the opponent's cardio. Rival fight-back cadence, mix-ups, and pressure climb steadily from Benny through Magnus.

Landing consecutive hits builds a combo streak that fills the **COMBO SUPER** meter. Higher streaks fill it faster, and clean dodges or counters add a bonus. Getting hit or letting the combo window expire drops the streak, but the meter keeps what you already earned. At 100% the SUPER button lights up.
