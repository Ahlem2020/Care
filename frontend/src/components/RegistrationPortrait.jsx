import { useId, useState } from 'react';
import Select from 'react-select';
import countryData from 'flag-icons/country.json';
import { Avatar, Icon, PortraitPicker } from './ui';
import BirthdayField from './BirthdayField';
import './RegistrationPortrait.css';

const flags = import.meta.glob('../../node_modules/flag-icons/flags/4x3/*.svg', {
  eager: true, import: 'default', query: '?url&no-inline',
});
const names = new Intl.DisplayNames(['fr'], { type: 'region' });
// 54 États membres de l'Union africaine
const africanCodes = new Set(('dz ao bj bw bf bi cv cm cf td km ci cd dj eg gq er sz et ga gm gh gn gw ke ls lr '
  + 'ly mg mw ml mr mu ma mz na ne ng cg rw st sn sc sl so za ss sd tz tg tn ug zm zw').split(' '));
const countries = countryData.filter(item => item.iso && africanCodes.has(item.code))
  .map(({ code }) => ({
    value: code, label: names.of(code.toUpperCase()),
    flag: flags['../../node_modules/flag-icons/flags/4x3/' + code + '.svg'],
  })).sort((a, b) => a.label.localeCompare(b.label, 'fr'));

const colors = {
  azure: 'dz eg ly ma sd tn eh',
  gold: 'bj bf cv ci gm gh gn gw lr ml mr ne ng sn sl tg sh',
  teal: 'ao cm cf td cg cd gq ga st',
  coral: 'bi km dj er et ke mg mw mu yt mz re rw sc so ss tz ug zm zw',
  plum: 'bw sz ls na za',
};

function countryAccent(code) {
  if (!code) return null;
  return Object.keys(colors).find(color => colors[color].split(' ').includes(code)) ?? 'indigo';
}

function CountryOption({ flag, label }) {
  return <span className="country-option"><img src={flag} alt="" width="24" height="18" loading="lazy" />
    <span>{label}</span></span>;
}

function localDate(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')].join('-');
}

function ageBand(birthday, today) {
  if (!birthday || birthday > today) return 'any';
  const cutoff = String(Number(today.slice(0, 4)) - 60) + today.slice(4);
  return birthday <= cutoff ? 'senior' : 'adult';
}

const variants = { adult: [1, 3, 4], senior: [2], any: [1, 2, 3, 4] };
function draw(band, current) {
  const pool = variants[band].filter(id => id !== current);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : current;
}

const genderOptions = [['F', 'Femme'], ['M', 'Homme']];

export default function RegistrationPortrait({ role, name, value = {}, onChange, preferences, onPreferencesChange }) {
  const [local, setLocal] = useState({});
  const { birthday = '', country = null } = preferences ?? local;
  const update = onPreferencesChange ?? setLocal;
  const id = useId();
  const today = localDate(new Date());
  const band = ageBand(birthday, today);
  const { avatar_gender: gender, avatar_variant: variant, avatar_accent: accent } = value;
  const isDoctor = role === 'doctor';
  const countryLabel = isDoctor ? 'Pays d’exercice' : 'Pays';

  function emit(next) {
    onChange({
      avatar_gender: next.gender ?? null,
      avatar_variant: next.gender ? draw(next.band ?? band, next.variant ?? variant) : 1,
      avatar_accent: next.accent !== undefined ? next.accent : accent ?? null,
      country: next.country !== undefined ? next.country : country?.value ?? null,
    });
  }

  function chooseGender(code) {
    emit({ gender: gender === code ? null : code, country: country?.value });
  }

  return <div className="signup-profile">
    <div className="signup-preferences">
      <fieldset className="signup-gender">
        <legend>Genre</legend>
        <div className="gender-options">
          {genderOptions.map(([code, label]) => (
            <button key={code} type="button" aria-pressed={gender === code}
              onClick={() => chooseGender(code)}>{label}</button>
          ))}
        </div>
      </fieldset>
      <BirthdayField value={birthday} max={today} onChange={date => {
        update({ birthday: date, country });
        const next = ageBand(date, today);
        if (gender && next !== band && !variants[next].includes(variant)) {
          emit({ gender, band: next, country: country?.value });
        }
      }} />
      <div className="signup-country">
        <label htmlFor={id}>{countryLabel}</label>
        <Select inputId={id} classNamePrefix="country" unstyled isClearable
          options={countries} value={country} placeholder="Choisir un pays"
          menuPlacement="auto" maxMenuHeight={235}
          noOptionsMessage={() => 'Aucun pays africain trouvé'}
          formatOptionLabel={option => <CountryOption {...option} />}
          onChange={next => {
            update({ birthday, country: next });
            emit({ gender, variant, accent: countryAccent(next?.value),
              country: next?.value ?? null });
          }} />
      </div>
    </div>

    <small>{isDoctor
      ? 'Le genre et le pays d’exercice sont facultatifs et enregistrés sur votre profil. La date de naissance sert uniquement à suggérer un portrait.'
      : 'Le genre et le pays sont facultatifs et enregistrés. La date de naissance sert uniquement à suggérer un portrait.'}</small>
  </div>;
}
