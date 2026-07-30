import test from 'node:test';
import assert from 'node:assert/strict';

import { TestFetch } from './fetch.js';

import crud_settings from '../crud_settings.json' with { type: 'json' }




for(const table of crud_settings.tables)
{
	console.log(`Testing table: ${table.name}`);

	const BASE_URL = `http://localhost:9050/${table.name}`;
	const fetcher = new TestFetch(BASE_URL);

	const get_200 = test('GET all is 200', async () =>
	{
		const response = await fetcher.getAll();

		assert.ok( response.status === 200, `Expected 200, got ${response.status}` );

		const contentType = response.headers.get('content-type') || '';
		assert.match(contentType, /application\/json/i);
	});


	const post_then_delete_is_OK = test('POST & DELETE is OK', async () => 
	{
		const response_post = await fetcher.post();
		assert.ok( response_post.status === 200, `Expected 200 on POST, got ${response_post.status}`);

		const responseBody = await response_post.json();
		assert.ok(responseBody.id !== undefined, 'Response body does not contain an id');

		const response_delete = await fetcher.delete(responseBody.id);
		assert.ok( response_delete.status === 200, `Expected 200 on DELETE, got ${response_delete.status}`);

	});

	const post_put_delete = test('Full CRUD with row count check.', async () => 
	{
		// count total rows at start
		const all_row_request_start = await fetcher.getAll(); 
		const all_rows_start = await all_row_request_start.json();
		const count_start = all_rows_start.length;

		const response_post = await fetcher.post();
		const id = (await response_post.json()).id;


		const updated_obj = {
			id: id,
		};

		for(const column of table.columns)
		{
			if(column.type === 'TEXT')
			{
				updated_obj[column.name] = `Updated string value`;
			}
			else if(column.type === 'INTEGER')
			{
				updated_obj[column.name] = 123456789;
			}
		}
		// console.log(`Updated object: ${JSON.stringify(updated_obj)}`);
		const response_put = await fetcher.put(updated_obj);
		assert.ok( response_put.status === 200, `Expected 200 after PUT, got ${response_put.status}`);

		const updated_item = await (await fetcher.get(id)).json();
		assert.equal(updated_item.title, updated_obj.title);
		assert.equal(updated_item.author, updated_obj.author);
		assert.equal(updated_item.source, updated_obj.source);

		const response_delete = await fetcher.delete(id);
		assert.ok( response_delete.status === 200, `Expected 200 after DELETE, got ${response_delete.status}`);
		
		// count total rows at start
		const all_row_request_end = await fetcher.getAll(); 
		const all_rows_end = await all_row_request_end.json();
		const count_end = all_rows_end.length;

		assert.ok(count_start === count_end, `Expected row count to be the same after CRUD operations. Start: ${count_start}, End: ${count_end}`);
	});

	console.log(`Tests for table ${table.name} completed.`);
}

