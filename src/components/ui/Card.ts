import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig, PropertyConfig } from '../../types';

export class CardComponent extends BaseComponent {
    type = 'card';
    name = 'Card';
    category = 'ui';
    icon = 'layout';
    description = 'Card container component';

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const card = document.createElement('div');
        card.className = 'comp-card';

        // Header
        if (props.title || props.subtitle) {
            const header = document.createElement('div');
            header.className = 'comp-card__header';

            if (props.title) {
                const title = document.createElement('h3');
                title.className = 'comp-card__title';
                title.textContent = props.title;
                header.appendChild(title);
            }

            if (props.subtitle) {
                const subtitle = document.createElement('p');
                subtitle.className = 'comp-card__subtitle';
                subtitle.textContent = props.subtitle;
                header.appendChild(subtitle);
            }

            card.appendChild(header);
        }

        // Image
        if (props.image) {
            const imageContainer = document.createElement('div');
            imageContainer.className = 'comp-card__image';

            const img = document.createElement('img');
            img.src = props.image;
            img.alt = props.title || 'Card image';
            if (props.imageHeight) {
                img.style.height = props.imageHeight;
                img.style.objectFit = 'cover';
            }
            imageContainer.appendChild(img);
            card.appendChild(imageContainer);
        }

        // Content
        if (props.content) {
            const content = document.createElement('div');
            content.className = 'comp-card__content';
            content.innerHTML = props.content;
            card.appendChild(content);
        }

        // Footer
        if (props.footer) {
            const footer = document.createElement('div');
            footer.className = 'comp-card__footer';
            footer.innerHTML = props.footer;
            card.appendChild(footer);
        }

        // Apply variant style
        if (props.variant) {
            card.classList.add(`comp-card--${props.variant}`);
        }

        // Apply shadow
        if (props.shadow !== undefined) {
            card.style.boxShadow = props.shadow ? 'var(--shadow-s)' : 'none';
        }

        wrapper.appendChild(card);
        return wrapper;
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'title',
                    type: 'string',
                    label: 'Title',
                    default: '',
                    placeholder: 'Card title'
                },
                {
                    name: 'subtitle',
                    type: 'string',
                    label: 'Subtitle',
                    default: '',
                    placeholder: 'Card subtitle'
                },
                {
                    name: 'image',
                    type: 'string',
                    label: 'Image URL',
                    default: '',
                    placeholder: 'https://...'
                },
                {
                    name: 'imageHeight',
                    type: 'string',
                    label: 'Image Height',
                    default: '200px',
                    placeholder: 'e.g., 200px, 10rem'
                },
                {
                    name: 'content',
                    type: 'string',
                    label: 'Content',
                    default: '',
                    placeholder: 'Card content (HTML supported)'
                },
                {
                    name: 'footer',
                    type: 'string',
                    label: 'Footer',
                    default: '',
                    placeholder: 'Footer content'
                },
                {
                    name: 'variant',
                    type: 'select',
                    label: 'Variant',
                    default: 'default',
                    options: [
                        { label: 'Default', value: 'default' },
                        { label: 'Outlined', value: 'outlined' },
                        { label: 'Elevated', value: 'elevated' }
                    ]
                },
                {
                    name: 'shadow',
                    type: 'boolean',
                    label: 'Shadow',
                    default: true
                }
            ]
        };
    }
}
