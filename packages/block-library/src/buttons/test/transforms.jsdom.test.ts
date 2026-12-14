import { describe, expect, it, vi } from 'vitest';
import transforms from '../transforms';

vi.mock( '@wordpress/blocks', async ( importOriginal ) => ( {
	...( await importOriginal< typeof import( '@wordpress/blocks' ) >() ),
	createBlock: (
		name: string,
		attributes: Record< string, unknown > = {},
		innerBlocks: unknown[] = []
	) => ( { name, attributes, innerBlocks } ),
} ) );

const paragraphTransform = transforms!
	.from!.filter(
		( transform ) =>
			transform.type === 'block' && transform.isMultiBlock === true
	)
	.find( ( { blocks } ) => blocks.includes( 'core/paragraph' ) )!;

const isMatch = paragraphTransform.isMatch!;

const transformParagraph = ( content: string ) =>
	(
		paragraphTransform.transform as unknown as (
			attributes: { content: string }[]
		) => { innerBlocks: { attributes: Record< string, unknown > }[] }
	 )( [ { content } ] ).innerBlocks[ 0 ].attributes;

const paragraphWithFootnote = {
	content:
		'Plans start at $5.<sup data-fn="fn-1" class="fn"><a href="#fn-1" id="fn-1-link">1</a></sup>',
};
const paragraphWithoutFootnote = { content: 'Learn more' };

describe( 'Paragraph to Buttons transform', () => {
	it( 'does not offer Buttons for a paragraph with a footnote', () => {
		expect( isMatch( [ paragraphWithFootnote ], [] ) ).toBe( false );
	} );

	it.each( [
		[ [ paragraphWithFootnote, paragraphWithoutFootnote ] ],
		[ [ paragraphWithoutFootnote, paragraphWithFootnote ] ],
	] )(
		'does not offer Buttons when a selected paragraph has a footnote (%#)',
		( paragraphs ) => {
			expect( isMatch( paragraphs, [] ) ).toBe( false );
		}
	);

	it( 'offers Buttons for short paragraphs without footnotes', () => {
		expect(
			isMatch(
				[
					paragraphWithoutFootnote,
					{ content: '<a href="https://example.com">View plans</a>' },
				],
				[]
			)
		).toBe( true );
	} );

	it( 'preserves the link target and rel attributes', () => {
		const attributes = transformParagraph(
			'<a href="https://example.com" target="_blank" rel="noreferrer noopener nofollow">Learn more</a>'
		);

		// `text` is not asserted: jsdom does not implement `innerText`.
		expect( attributes ).toMatchObject( {
			url: 'https://example.com',
			linkTarget: '_blank',
			rel: 'noreferrer noopener nofollow',
		} );
	} );

	it( 'does not set target or rel when the link has none', () => {
		const attributes = transformParagraph(
			'<a href="https://example.com">Learn more</a>'
		);

		expect( attributes.url ).toBe( 'https://example.com' );
		expect( attributes.linkTarget ).toBeUndefined();
		expect( attributes.rel ).toBeUndefined();
	} );
} );
