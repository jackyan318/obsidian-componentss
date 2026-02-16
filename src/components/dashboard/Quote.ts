// Quote Widget - 每日名言组件

import { BaseComponent } from '../base';
import { ComponentProps, EditorConfig } from '../../types';

interface Quote {
    text: string;
    author: string;
    category?: string;
}

export class QuoteComponent extends BaseComponent {
    type = 'quote';
    name = 'Quote';
    category = 'basic';
    icon = 'quote';
    description = 'Daily inspirational quote';

    private quotes: Quote[] = [
        { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
        { text: 'Innovation distinguishes between a leader and a follower.', author: 'Steve Jobs' },
        { text: 'Stay hungry, stay foolish.', author: 'Steve Jobs' },
        { text: 'The future belongs to those who believe in the beauty of their dreams.', author: 'Eleanor Roosevelt' },
        { text: 'It is during our darkest moments that we must focus to see the light.', author: 'Aristotle' },
        { text: 'The only impossible journey is the one you never begin.', author: 'Tony Robbins' },
        { text: 'Success is not final, failure is not fatal: it is the courage to continue that counts.', author: 'Winston Churchill' },
        { text: 'Believe you can and you\'re halfway there.', author: 'Theodore Roosevelt' },
        { text: 'The best time to plant a tree was 20 years ago. The second best time is now.', author: 'Chinese Proverb' },
        { text: 'Your time is limited, don\'t waste it living someone else\'s life.', author: 'Steve Jobs' },
        { text: 'The only limit to our realization of tomorrow is our doubts of today.', author: 'Franklin D. Roosevelt' },
        { text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt' },
        { text: 'Act as if what you do makes a difference. It does.', author: 'William James' },
        { text: 'What you get by achieving your goals is not as important as what you become by achieving your goals.', author: 'Zig Ziglar' },
        { text: 'The mind is everything. What you think you become.', author: 'Buddha' }
    ];

    render(props: ComponentProps): HTMLElement {
        const wrapper = this.createWrapper(props);

        const container = document.createElement('div');
        container.className = 'widget-quote';

        // Get quote
        const quote = this.getQuote(props);

        // Quote icon
        const quoteIcon = document.createElement('div');
        quoteIcon.className = 'widget-quote__icon';
        quoteIcon.textContent = '"';
        container.appendChild(quoteIcon);

        // Quote text
        const text = document.createElement('p');
        text.className = 'widget-quote__text';
        text.textContent = quote.text;
        container.appendChild(text);

        // Author
        const author = document.createElement('div');
        author.className = 'widget-quote__author';
        author.textContent = `— ${quote.author}`;
        container.appendChild(author);

        // Refresh button
        if (props.showRefresh !== false) {
            const refreshBtn = document.createElement('button');
            refreshBtn.className = 'widget-quote__refresh';
            refreshBtn.textContent = '↻';
            refreshBtn.title = 'New Quote';
            refreshBtn.onclick = () => {
                const newQuote = this.getRandomQuote();
                text.textContent = newQuote.text;
                author.textContent = `— ${newQuote.author}`;
            };
            container.appendChild(refreshBtn);
        }

        wrapper.appendChild(container);
        return wrapper;
    }

    private getQuote(props: ComponentProps): Quote {
        // Check if custom quote is provided
        if (props.quote && props.author) {
            return {
                text: props.quote,
                author: props.author,
                category: props.category
            };
        }

        // Check for daily quote mode
        if (props.mode === 'daily') {
            return this.getDailyQuote();
        }

        // Random quote
        return this.getRandomQuote();
    }

    private getRandomQuote(): Quote {
        return this.quotes[Math.floor(Math.random() * this.quotes.length)];
    }

    private getDailyQuote(): Quote {
        // Use date as seed for consistent daily quote
        const today = new Date();
        const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
        const index = seed % this.quotes.length;
        return this.quotes[index];
    }

    getEditorConfig(): EditorConfig {
        return {
            properties: [
                {
                    name: 'mode',
                    type: 'select',
                    label: 'Quote Mode',
                    default: 'random',
                    options: [
                        { label: 'Random', value: 'random' },
                        { label: 'Daily (Same quote each day)', value: 'daily' }
                    ]
                },
                {
                    name: 'quote',
                    type: 'string',
                    label: 'Custom Quote',
                    default: '',
                    placeholder: 'Enter a custom quote'
                },
                {
                    name: 'author',
                    type: 'string',
                    label: 'Author',
                    default: '',
                    placeholder: 'Author name'
                },
                {
                    name: 'showRefresh',
                    type: 'boolean',
                    label: 'Show Refresh Button',
                    default: true
                }
            ]
        };
    }
}
