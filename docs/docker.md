# Docker nel progetto app-permessi

Questo documento spiega che cos'è Docker, come si avvia e si ferma l'ambiente del progetto e che cosa significa ogni riga di [`docker-compose.yml`](../docker-compose.yml).

## Indice

1. [Che problema risolve](#1-che-problema-risolve)
2. [Le parole da conoscere](#2-le-parole-da-conoscere)
3. [Avvio e arresto](#3-avvio-e-arresto)
4. [Il file `.env`](#4-il-file-env)
5. [Il file `docker-compose.yml` riga per riga](#5-il-file-docker-composeyml-riga-per-riga)
6. [Riepilogo](#6-riepilogo)

---

## 1. Che problema risolve

Per far funzionare l'app serve un database PostgreSQL. Senza Docker ogni studente dovrebbe:

- scaricare e installare PostgreSQL, con una procedura diversa su Windows, macOS e Linux;
- scegliere la versione giusta (ognuno rischia di installarne una diversa);
- creare a mano l'utente, il database e le tabelle;
- ricordarsi di disinstallare tutto a fine progetto.

È il classico problema del **"sul mio computer funziona"**: lo stesso codice si comporta in modo diverso perché l'ambiente intorno è diverso.

Con Docker l'ambiente è **descritto in un file** (`docker-compose.yml`). Chiunque lo esegua ottiene la stessa versione di PostgreSQL, configurata allo stesso modo, con le stesse tabelle e gli stessi dati di prova. Basta un comando, e un altro comando lo cancella senza lasciare tracce sul computer.

---

## 2. Le parole da conoscere

| Parola | Che cos'è | Un paragone |
|---|---|---|
| **Immagine** | Un pacchetto pronto e in sola lettura con un programma e tutto ciò che gli serve (per esempio `postgres:17`). Si scarica da Docker Hub. | La ricetta |
| **Container** | Un'immagine in esecuzione. Dalla stessa immagine si possono avviare più container. | Il piatto cucinato dalla ricetta |
| **Volume** | Uno spazio di memoria gestito da Docker, dove i dati sopravvivono anche se il container viene cancellato. | La dispensa, che resta anche se butti il piatto |
| **Docker Compose** | Lo strumento che legge `docker-compose.yml` e avvia insieme tutti i container descritti. | Il menu completo |

### Un container non è una macchina virtuale

Una **macchina virtuale** simula un intero computer, con il suo sistema operativo completo: è pesante e lenta ad avviarsi.

Un **container** invece è un normale processo del sistema, isolato dagli altri: ha il suo file system e la sua rete, ma usa il kernel del sistema che lo ospita. Per questo parte in pochi secondi e occupa poca memoria.

> Su macOS e Windows, Docker Desktop avvia **una sola** piccola macchina virtuale Linux, che ospita tutti i container. Su Linux non serve nessuna macchina virtuale.

---

## 3. Avvio e arresto

Tutti i comandi vanno eseguiti dalla **cartella principale del progetto**, quella che contiene `docker-compose.yml`.

### Avviare l'ambiente

```bash
docker compose up -d
```

- `up` crea e avvia i container descritti nel file. La prima volta scarica anche le immagini, quindi ci mette un po' di più.
- `-d` (*detached*) li fa girare in sottofondo e restituisce subito il terminale.

### Controllare che stiano funzionando

```bash
docker compose ps
```

Mostra i container, le porte e lo stato. PostgreSQL deve risultare `healthy` (in salute).

### Fermare l'ambiente

```bash
docker compose down
```

Ferma e cancella i container. **I dati restano nel volume**: al prossimo `up` li ritrovi.

### Ripartire da zero

```bash
docker compose down -v
docker compose up -d
```

L'opzione `-v` cancella anche i volumi, quindi **tutti i dati del database**. Al successivo `up` PostgreSQL ricrea le tabelle e reinserisce i dati di prova. Utile quando hai sporcato il database durante i test.

### Altri comandi utili

| Comando | Effetto |
|---|---|
| `docker compose logs -f postgres` | mostra i messaggi di PostgreSQL in tempo reale (`Ctrl+C` per uscire) |
| `docker compose exec postgres psql -U utente_app -d permessi` | apre una console SQL dentro il container |

---

## 4. Il file `.env`

Le password **non si scrivono mai** dentro `docker-compose.yml`, perché quel file finisce su Git e chiunque potrebbe leggerle. Il file contiene solo dei riferimenti come `${POSTGRES_PASSWORD}`, che Docker Compose sostituisce con i valori scritti nel file `.env`, nella stessa cartella.

La prima volta:

```bash
cp .env.example .env
```

poi apri `.env` e compila i valori. Il file `.env` è elencato in `.gitignore`, quindi non viene mai caricato su Git.

Nel file compose trovi due forme:

| Forma | Significato |
|---|---|
| `${POSTGRES_PASSWORD:?}` | Obbligatoria: se manca o è vuota, Docker Compose si ferma con un errore e non avvia nulla. |
| `${POSTGRES_PORT:-5432}` | Facoltativa: se manca, usa il valore dopo `:-`, cioè `5432`. In questo progetto il `.env` la imposta a `5433`. |

Le password sono obbligatorie apposta: meglio un errore chiaro all'avvio che un database protetto da una password nota a tutti.

---

## 5. Il file `docker-compose.yml` riga per riga

Il file ha due sezioni principali:

- `services`: i container da avviare. Qui sono due, `postgres` e `pgadmin`.
- `volumes`: i volumi usati dai container.

Il formato è YAML: la struttura è data dall'**indentazione** (gli spazi a inizio riga), quindi gli spazi contano.

### Il servizio `postgres`

```yaml
postgres:
  image: postgres:17
  container_name: app-permessi-postgres
  restart: unless-stopped
  environment:
    POSTGRES_USER: ${POSTGRES_USER:?}
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?}
    POSTGRES_DB: ${POSTGRES_DB:?}
  ports:
    - "127.0.0.1:${POSTGRES_PORT:-5432}:5432"
  security_opt:
    - no-new-privileges:true
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./db/schema.sql:/docker-entrypoint-initdb.d/01_schema.sql:ro
    - ./db/seed.sql:/docker-entrypoint-initdb.d/02_seed.sql:ro
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]
    interval: 5s
    timeout: 5s
    retries: 10
```

#### `postgres:`

Il **nome del servizio**. Si usa nei comandi (`docker compose logs postgres`) e funziona anche come **nome di rete**: gli altri container raggiungono il database all'indirizzo `postgres`, come se fosse un nome di dominio.

#### `image: postgres:17`

L'immagine da usare: PostgreSQL ufficiale, versione 17. La parte dopo i due punti è il **tag**, cioè la versione. Fissarla evita sorprese: senza tag Docker scaricherebbe l'ultima versione, che domani potrebbe essere diversa.

#### `container_name: app-permessi-postgres`

Il nome del container. Senza questa riga Docker ne genererebbe uno automatico (per esempio `app-permessi-postgres-1`). Un nome fisso è più comodo nei comandi come `docker logs app-permessi-postgres`.

#### `restart: unless-stopped`

Se il container si blocca, o se il computer si riavvia, Docker lo fa ripartire da solo. Non lo riavvia solo se l'hai fermato tu di proposito.

#### `environment:`

Le **variabili d'ambiente** passate al container. L'immagine di PostgreSQL le legge al primo avvio per prepararsi:

| Variabile | Effetto |
|---|---|
| `POSTGRES_USER` | crea l'utente con questo nome |
| `POSTGRES_PASSWORD` | gli assegna questa password |
| `POSTGRES_DB` | crea un database con questo nome |

I valori arrivano dal file `.env` (vedi la [sezione 4](#4-il-file-env)).

#### `ports:`

```yaml
- "127.0.0.1:${POSTGRES_PORT:-5432}:5432"
```

Un container è isolato anche nella rete: senza questa riga nessun programma sul tuo computer potrebbe raggiungerlo. La riga **pubblica** una porta, cioè collega una porta del computer a una porta del container. Si legge così:

```
127.0.0.1  :  5433            :  5432
indirizzo     porta sul           porta dentro
del computer  computer            il container
```

La porta sul computer arriva da `POSTGRES_PORT` del `.env` (qui `5433`); quella dentro il container è sempre `5432`, la porta standard di PostgreSQL. Le due porte non devono per forza coincidere: usare la 5433 evita il conflitto con un eventuale PostgreSQL già installato sul computer, che occupa la 5432.

L'API, che gira sul computer, si collega a `localhost:5433` e Docker inoltra la connessione alla porta 5432 del PostgreSQL nel container.

**Perché `127.0.0.1`?** È l'indirizzo che significa "solo questo computer". Senza, la porta sarebbe aperta anche verso la rete: chiunque fosse collegato allo stesso Wi-Fi, per esempio a scuola, potrebbe tentare di entrare nel database.

#### `security_opt: - no-new-privileges:true`

Un'opzione di sicurezza: i programmi dentro il container non possono ottenere più permessi di quelli con cui sono partiti. Se qualcuno riuscisse a eseguire codice nel container, non potrebbe diventare amministratore.

#### `volumes:`

Qui ci sono due tipi diversi di collegamento.

**Un volume con nome:**

```yaml
- pgdata:/var/lib/postgresql/data
```

`/var/lib/postgresql/data` è la cartella dove PostgreSQL salva i dati, dentro il container. Collegandola al volume `pgdata`, i dati vengono salvati fuori dal container, in uno spazio gestito da Docker. Così sopravvivono a `docker compose down`, che cancella il container. Si perdono solo con `down -v`.

**Due file del progetto (*bind mount*):**

```yaml
- ./db/schema.sql:/docker-entrypoint-initdb.d/01_schema.sql:ro
- ./db/seed.sql:/docker-entrypoint-initdb.d/02_seed.sql:ro
```

Rendono visibili dentro il container due file del progetto. Il formato è `percorso sul computer : percorso nel container`.

La cartella `/docker-entrypoint-initdb.d` ha un significato speciale per l'immagine di PostgreSQL: **al primo avvio**, quando il volume dei dati è vuoto, esegue in ordine alfabetico gli script che contiene. Per questo i file si chiamano `01_...` e `02_...`: prima lo schema crea le tabelle, poi il seed inserisce i dati di prova.

> Se il volume contiene già un database, gli script **non** vengono rieseguiti. Se modifichi `schema.sql` o `seed.sql`, per vedere le modifiche devi ripartire da zero con `docker compose down -v`.

`:ro` (*read only*) significa sola lettura: il container può leggere i file ma non modificarli.

#### `healthcheck:`

Docker controlla periodicamente se il servizio funziona davvero, non solo se il container è acceso. PostgreSQL infatti impiega qualche secondo a essere pronto dopo l'avvio.

| Voce | Significato |
|---|---|
| `test` | il comando di controllo: `pg_isready` risponde con successo solo quando il database accetta connessioni |
| `interval: 5s` | ripete il controllo ogni 5 secondi |
| `timeout: 5s` | se il comando non risponde entro 5 secondi, il controllo è fallito |
| `retries: 10` | dopo 10 fallimenti di fila il container viene segnato `unhealthy` |

Il doppio dollaro in `$${POSTGRES_USER}` dice a Docker Compose di **non** sostituire la variabile leggendo il `.env`, ma di lasciarla al container, che la legge dalle proprie variabili d'ambiente.

### Il servizio `pgadmin`

pgAdmin è un'interfaccia web per guardare e interrogare il database, raggiungibile su http://localhost:5050.

```yaml
pgadmin:
  image: dpage/pgadmin4:9
  container_name: app-permessi-pgadmin
  restart: unless-stopped
  environment:
    PGADMIN_DEFAULT_EMAIL: ${PGADMIN_EMAIL:?}
    PGADMIN_DEFAULT_PASSWORD: ${PGADMIN_PASSWORD:?}
    PGADMIN_CONFIG_SERVER_MODE: "False"
    PGADMIN_CONFIG_MASTER_PASSWORD_REQUIRED: "False"
    PGADMIN_LISTEN_PORT: 5050
  ports:
    - "127.0.0.1:${PGADMIN_PORT:-5050}:5050"
  security_opt:
    - no-new-privileges:true
  volumes:
    - ./db/pgadmin/servers.json:/pgadmin4/servers.json:ro
    - pgadmin-data:/var/lib/pgadmin
  depends_on:
    postgres:
      condition: service_healthy
```

Le voci `image`, `container_name`, `restart`, `ports` e `security_opt` funzionano come per `postgres`. Cambia il resto.

#### `environment:`

| Variabile | Effetto |
|---|---|
| `PGADMIN_DEFAULT_EMAIL`, `PGADMIN_DEFAULT_PASSWORD` | l'account amministratore di pgAdmin. L'immagine non parte senza. |
| `PGADMIN_CONFIG_SERVER_MODE: "False"` | modalità "desktop": pgAdmin non chiede il login, come un programma installato sul proprio computer |
| `PGADMIN_CONFIG_MASTER_PASSWORD_REQUIRED: "False"` | non chiede una password aggiuntiva per proteggere le password salvate |
| `PGADMIN_LISTEN_PORT: 5050` | la porta su cui pgAdmin ascolta dentro il container |

> Senza login, pgAdmin è comodo ma pericoloso se raggiungibile da altri. Per questo la porta è pubblicata solo su `127.0.0.1`. In produzione pgAdmin non si installa.

**Perché fissare la porta?** Di solito pgAdmin ascolta sulla porta 80, ma con `no-new-privileges` l'immagine sceglie da sola un'altra porta (la 8080). Indicandola in modo esplicito con `PGADMIN_LISTEN_PORT`, la porta dentro il container è sempre quella scritta in `ports` e non dipende da come l'immagine decide.

#### `volumes:`

- `./db/pgadmin/servers.json:/pgadmin4/servers.json:ro`: un file del progetto con la connessione al database già configurata. Per questo in pgAdmin trovi già il server "permessi (Docker)". Nel file l'indirizzo del database è `postgres`, il nome del servizio.
- `pgadmin-data:/var/lib/pgadmin`: un volume dove pgAdmin salva le sue impostazioni, così non le perdi a ogni riavvio.

#### `depends_on:`

```yaml
depends_on:
  postgres:
    condition: service_healthy
```

pgAdmin parte solo **dopo** che `postgres` è `healthy`, cioè quando il controllo `pg_isready` ha avuto successo. Senza la condizione, Docker aspetterebbe solo l'avvio del container, non che il database sia davvero pronto.

### La sezione `volumes` finale

```yaml
volumes:
  pgdata:
  pgadmin-data:
```

Dichiara i volumi con nome usati dai servizi. Docker li crea al primo avvio aggiungendo davanti il nome del progetto (il nome della cartella): `app-permessi_pgdata` e `app-permessi_pgadmin-data`. Puoi vederli con:

```bash
docker volume ls
```

### La rete (che nel file non c'è)

Il file non dichiara nessuna rete, eppure pgAdmin raggiunge PostgreSQL. Docker Compose crea infatti in automatico una rete per il progetto (`app-permessi_default`) e ci collega tutti i servizi. Dentro questa rete ogni servizio si raggiunge con il proprio nome: `postgres`, `pgadmin`.

| Chi si collega | Indirizzo usato | Perché |
|---|---|---|
| L'API, che gira sul computer | `localhost:5433` | passa dalla porta pubblicata con `ports` |
| pgAdmin, che è nella stessa rete Docker | `postgres:5432` | usa il nome del servizio, senza uscire da Docker |

---

## 6. Riepilogo

```
il tuo computer
│
│  localhost:5433 ──────────────┐        localhost:5050 ─────────┐
│                               │                                │
│  ┌──── rete app-permessi_default (creata da Docker Compose) ───┼───────┐
│  │                            ▼                                ▼       │
│  │   ┌───────────────────────────┐        ┌───────────────────────┐    │
│  │   │ postgres                  │◀───────│ pgadmin               │    │
│  │   │ postgres:17               │postgres│ dpage/pgadmin4:9      │    │
│  │   │                           │ :5432  │                       │    │
│  │   └─────────────┬─────────────┘        └───────────┬───────────┘    │
│  └─────────────────┼──────────────────────────────────┼────────────────┘
│                    ▼                                  ▼
│        volume app-permessi_pgdata          volume app-permessi_pgadmin-data
```

| Cosa voglio fare | Comando |
|---|---|
| Avviare database e pgAdmin | `docker compose up -d` |
| Vedere se funzionano | `docker compose ps` |
| Fermarli, tenendo i dati | `docker compose down` |
| Ripartire con il database pulito | `docker compose down -v` e poi `docker compose up -d` |
