# KälteFlow – Backend SDK

Hinweise für Agents, die im Backend SDK arbeiten.

## Code-Konventionen

Diese Regeln gelten für jeden neuen und jeden geänderten Code.

### Interfaces

- Interfaces beginnen **immer** mit einem großen `I`, danach folgt der Name in PascalCase.
  - Richtig: `ICustomer`, `IUserContact`, `ICustomerService`
  - Falsch: `Customer`, `CustomerInterface`, `customerService`

### API-Definitionen (DTOs)

- DTOs werden **nur im Backend** definiert: `backend-sdk`, `core/backend` und die Backends der Module.
  In `shared`, `frontend-sdk`, `frontend-theme` und `core/frontend` gibt es keine DTOs.
- Jede API-Definition endet auf `Dto`. Aufbau: **Name + Zusatzwort + `Dto`**, das Zusatzwort ist `Body` oder `Response`.
- Ablage im Ordner `dto/`:

| Ordner | Inhalt | Name | Beispiel |
|---|---|---|---|
| `dto/body/` | Request-Body | `<Name>BodyDto` | `CreateCustomerBodyDto` |
| `dto/definations/` | Datenobjekt, Baustein für Body und Response, `implements` das `I…`-Interface aus `@kaelteflow/shared` | `<Name>Dto` | `CustomerDto` |
| `dto/response/` | Response | `<Name>ResponseDto` | `CustomerResponseDto`, `CustomersResponseDto` |

#### Response-DTOs werden generiert

Response-DTOs werden **nicht** als Klasse von Hand geschrieben. Sie werden mit den Funktionen aus `@kaelteflow/backend-sdk` erzeugt (`src/dto/response/`):

- `CreateResponseDto(ItemDto, EntitiesDto?)` → `{ data, entities }`, für ein einzelnes Objekt.
- `CreateSearchResponseDto(ItemDto, EntitiesDto?)` → `{ statistics, data[], entities }`, für Listen.

Von Hand geschrieben wird nur die Entities-Klasse, Name `<Name>EntitiesResponseDto`.

```ts
export class CustomerEntitiesResponseDto {
    @IsObject()
    @JSONSchema({ type: 'object', additionalProperties: { $ref: '#/components/schemas/UserDto' } })
    users!: Record<string, IDatabaseEntry<IUser>>;
}

export const CustomerResponseDto  = CreateResponseDto(CustomerDto, CustomerEntitiesResponseDto);
export const CustomersResponseDto = CreateSearchResponseDto(CustomerDto, CustomerEntitiesResponseDto);
```

- Einzelnes Objekt: `<Name>ResponseDto`. Liste: `<Name>sResponseDto` (Plural).
- Fehlt eine Hülle, wird sie als neue `Create…ResponseDto`-Funktion im `backend-sdk` ergänzt. Keine eigene Response-Klasse im Controller oder im Modul.
