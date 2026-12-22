'use strict';
const id = crypto.randomUUID();

const form = document.querySelector('.form');
const containerWorkouts = document.querySelector('.workouts');
const inputType = document.querySelector('.form__input--type');
const inputDistance = document.querySelector('.form__input--distance');
const inputDuration = document.querySelector('.form__input--duration');
const inputCadence = document.querySelector('.form__input--cadence');
const inputElevation = document.querySelector('.form__input--elevation');
const removeStorage = document.querySelector('.clearLocalStorage');

/////////////////////////////////////
class WorkOut {
  date = new Date();
  id = crypto.randomUUID();
  constructor(coord, duration, distance) {
    this.coord = coord;
    this.duration = duration;
    this.distance = distance;
  }
  setInfo() {
    // prettier-ignore
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    //
    this.info = `${this.type.slice(0, 1).toUpperCase()}${this.type.slice(1)} on ${months[this.date.getMonth()]} ${this.date.getDate()}`;
    return this.info;
  }
}

class Running extends WorkOut {
  type = 'running';
  constructor(coord, duration, distance, cadence) {
    super(coord, duration, distance);
    this.cadence = cadence;
    this.calcPace();
    this.setInfo();
  }

  calcPace() {
    this.pace = this.duration / this.distance;
    return this.pace;
  }
}

class Cycling extends WorkOut {
  type = 'cycling';
  constructor(coord, duration, distance, elevation) {
    super(coord, duration, distance);
    this.elevation = elevation;
    this.calcSpeed();
    this.setInfo();
  }

  calcSpeed() {
    this.speed = this.distance / (this.duration / 60);
    return this.speed;
  }
}

//////////////////////////////////////////////////////
class App {
  #map;
  #clickingPoints;
  #workOuts = [];
  constructor() {
    this._getPosition();
    this._getLocalStorage();
    form.addEventListener('submit', this._newWorkOut.bind(this));
    //togling
    inputType.addEventListener('change', this._toggleElevetionField);
    containerWorkouts.addEventListener('click', this._touchingBar.bind(this));
    removeStorage.addEventListener(
      'click',
      this._clearingLocalStorage.bind(this),
    );
  }
  _getPosition() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        this._loadMap.bind(this),
        function () {
          alert('please turn on the location');
        },
      );
    } else {
      alert('the geolocation is not supported');
    }
  }
  _loadMap(pos) {
    let { latitude, longitude } = pos.coords;
    let currentLocationPoint = [latitude, longitude];

    this.#map = L.map('map').setView(currentLocationPoint, 13);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.#map);
    //clickng
    this.#map.on('click', this._showForm.bind(this));
    this.#workOuts.forEach(el => {
      this._renderWorkOutMarker(el);
    });
  }
  _showForm(point) {
    this.#clickingPoints = point;
    form.classList.remove('hidden');
    inputDistance.focus();
  }
  _toggleElevetionField() {
    inputCadence.closest('.form__row').classList.toggle('form__row--hidden');
    inputElevation.closest('.form__row').classList.toggle('form__row--hidden');
  }
  _newWorkOut(e) {
    e.preventDefault();
    //////////////////////////////////////
    let aprovingNumber = (...num) => {
      return num.every(el => Number.isFinite(el));
    };
    ///////////////////////////////////////
    let positiveNum = (...num) => {
      return num.every(el => el > 0);
    };
    let work;
    /////////////////////////////////////////////
    let { lat, lng } = this.#clickingPoints.latlng;
    let clinkingPoint = [lat, lng];
    let type = inputType.value;
    let duration = +inputDuration.value;
    let distance = +inputDistance.value;
    //////////////////////////////////////////////
    if (type == 'running') {
      let cadence = +inputCadence.value;
      if (
        !aprovingNumber(duration, distance, cadence) ||
        !positiveNum(duration, distance, cadence)
      ) {
        return alert('please enter a number type or enter a postive number');
      }
      work = new Running(clinkingPoint, duration, distance, cadence);
      this.#workOuts.push(work);
    }
    //////////////////////////////////////////////////
    if (type == 'cycling') {
      let elevationGain = +inputElevation.value;
      if (
        !aprovingNumber(duration, distance, elevationGain) ||
        !positiveNum(duration, distance)
      ) {
        return alert('please enter a number type or enter a postive number');
      }

      work = new Cycling(clinkingPoint, duration, distance, elevationGain);
      this.#workOuts.push(work);
    }
    console.log(this.#workOuts);
    ////////////////////////////////clearing fields
    inputCadence.value =
      inputDistance.value =
      inputDuration.value =
      inputElevation.value =
        '';
    this._renderWorkOutMarker(work);
    this._renderWorkOut(work);
    this._hideForm();
    this._setLocalStorage();

    //
  }
  _renderWorkOutMarker(workout) {
    L.marker(workout.coord)
      .addTo(this.#map)
      .bindPopup(
        L.popup({
          autoClose: false,
          closeOnClick: false,
          maxWidth: 200,
          minWidth: 100,
          className: `${workout.type}-popup`,
        }),
      )
      .setPopupContent('workout')
      .openPopup();
  }
  _renderWorkOut(workout) {
    let html = `<li class="workout workout--${workout.type}" data-id="${workout.id}">
          <h2 class="workout__title">${workout.info}</h2>
          <div class="workout__details">
            <span class="workout__icon">${workout.type == 'running' ? '🏃‍♂️' : '🚴‍♀️'}</span>
            <span class="workout__value">${workout.distance}</span>
            <span class="workout__unit">km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⏱</span>
            <span class="workout__value">${workout.duration}</span>
            <span class="workout__unit">min</span>
          </div>`;
    if (workout.type == 'running') {
      html += ` <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.pace.toFixed(2)}</span>
            <span class="workout__unit">min/km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">🦶🏼</span>
            <span class="workout__value">178</span>
            <span class="workout__unit">${workout.cadence}</span>
          </div>
        </li>`;
    }
    if (workout.type == 'cycling') {
      html += `<div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.speed.toFixed(2)}</span>
            <span class="workout__unit">km/h</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⛰</span>
            <span class="workout__value">${workout.elevation}</span>
            <span class="workout__unit">m</span>
          </div>
        </li> -->`;
    }
    form.insertAdjacentHTML('afterend', html);
  }
  _hideForm() {
    form.style.display = 'none';
    form.classList.add('hidden');
    setTimeout(() => {
      form.style.display = 'grid';
    }, 1000);
  }
  _touchingBar(e) {
    let target = e?.target?.closest('.workout');
    if (!target) return;
    let main = this.#workOuts.find(el => el.id == target.dataset.id);
    this.#map.setView(main.coord, 13, {
      animate: true,
      pan: { duration: 1 },
    });
  }
  _setLocalStorage() {
    localStorage.setItem('allWorkOut', JSON.stringify(this.#workOuts));
  }
  _getLocalStorage() {
    let datas = JSON.parse(localStorage.getItem('allWorkOut'));
    this.#workOuts = datas || [];
    if (!datas) return;
    this.#workOuts.forEach(el => {
      this._renderWorkOut(el);
    });
  }
  _clearingLocalStorage() {
    localStorage.removeItem('allWorkOut');
    location.reload();
  }
}
let app1 = new App();

//form submit
