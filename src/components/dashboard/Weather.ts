// Weather Widget - 天气组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';

interface WeatherData {
    temp: number;
    condition: string;
    icon: string;
    location: string;
    humidity?: number;
    wind?: number;
    forecast?: Array<{ day: string; high: number; low: number; icon: string }>;
}

export class WeatherComponent extends BaseComponent {
    type = 'weather';
    name = 'Weather';
    category = 'info';
    icon = 'cloud';
    description = 'Weather information display';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-weather';

        // Get weather data (use sample for now)
        const weather: WeatherData = props.weather || this.getSampleWeather();

        // Main display
        const main = document.createElement('div');
        main.className = 'widget-weather__main';

        // Icon
        const iconEl = document.createElement('div');
        iconEl.className = 'widget-weather__icon';
        iconEl.textContent = weather.icon;
        main.appendChild(iconEl);

        // Temperature
        const tempContainer = document.createElement('div');
        tempContainer.className = 'widget-weather__temp-container';

        const temp = document.createElement('div');
        temp.className = 'widget-weather__temp';
        const unit = props.unit || 'celsius';
        temp.textContent = `${Math.round(weather.temp)}°`;
        tempContainer.appendChild(temp);

        const condition = document.createElement('div');
        condition.className = 'widget-weather__condition';
        condition.textContent = weather.condition;
        tempContainer.appendChild(condition);

        const location = document.createElement('div');
        location.className = 'widget-weather__location';
        location.textContent = weather.location;
        tempContainer.appendChild(location);

        main.appendChild(tempContainer);
        container.appendChild(main);

        // Details
        if (props.showDetails !== false) {
            const details = document.createElement('div');
            details.className = 'widget-weather__details';

            if (weather.humidity) {
                const humidity = document.createElement('div');
                humidity.className = 'widget-weather__detail';
                humidity.innerHTML = `<span class="detail-icon">💧</span><span class="detail-value">${weather.humidity}%</span><span class="detail-label">Humidity</span>`;
                details.appendChild(humidity);
            }

            if (weather.wind) {
                const wind = document.createElement('div');
                wind.className = 'widget-weather__detail';
                wind.innerHTML = `<span class="detail-icon">💨</span><span class="detail-value">${weather.wind} km/h</span><span class="detail-label">Wind</span>`;
                details.appendChild(wind);
            }

            container.appendChild(details);
        }

        // Forecast
        if (props.showForecast && weather.forecast) {
            const forecast = document.createElement('div');
            forecast.className = 'widget-weather__forecast';

            for (const day of weather.forecast) {
                const dayEl = document.createElement('div');
                dayEl.className = 'widget-weather__forecast-day';
                dayEl.innerHTML = `
                    <span class="forecast-day-name">${day.day}</span>
                    <span class="forecast-day-icon">${day.icon}</span>
                    <span class="forecast-day-temps">${day.high}° / ${day.low}°</span>
                `;
                forecast.appendChild(dayEl);
            }

            container.appendChild(forecast);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private getSampleWeather(): WeatherData {
        const conditions = [
            { condition: 'Sunny', icon: '☀️' },
            { condition: 'Partly Cloudy', icon: '⛅' },
            { condition: 'Cloudy', icon: '☁️' },
            { condition: 'Rainy', icon: '🌧️' },
            { condition: 'Snowy', icon: '❄️' }
        ];

        const random = Math.floor(Math.random() * conditions.length);

        return {
            temp: 18 + Math.random() * 15,
            condition: conditions[random].condition,
            icon: conditions[random].icon,
            location: 'Your Location',
            humidity: 45 + Math.floor(Math.random() * 30),
            wind: 5 + Math.floor(Math.random() * 20),
            forecast: [
                { day: 'Mon', high: 25, low: 18, icon: '☀️' },
                { day: 'Tue', high: 23, low: 16, icon: '⛅' },
                { day: 'Wed', high: 20, low: 14, icon: '🌧️' },
                { day: 'Thu', high: 22, low: 15, icon: '⛅' },
                { day: 'Fri', high: 26, low: 18, icon: '☀️' }
            ]
        };
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'unit',
                    type: 'select',
                    label: 'Temperature Unit',
                    default: 'celsius',
                    options: [
                        { label: 'Celsius', value: 'celsius' },
                        { label: 'Fahrenheit', value: 'fahrenheit' }
                    ]
                },
                {
                    name: 'showDetails',
                    type: 'boolean',
                    label: 'Show Details',
                    default: true
                },
                {
                    name: 'showForecast',
                    type: 'boolean',
                    label: 'Show 5-Day Forecast',
                    default: false
                },
                {
                    name: 'location',
                    type: 'string',
                    label: 'Location',
                    default: '',
                    placeholder: 'City name'
                }
            ]
        };
    }
}
