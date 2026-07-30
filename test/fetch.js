

export class TestFetch
{
    BASE_URL = "";

    constructor(base_url)
    {
        this.BASE_URL = base_url;
    }

	async getAll() {
		const response = await fetch(`${this.BASE_URL}/`, {
			method: 'get',
			headers: {
				'content-type': 'application/json'
			}
		});
		return response;
	}

	async get(id) {
		const response = await fetch(`${this.BASE_URL}/${id}`, {
			method: 'get',
			headers: {
				'content-type': 'application/json'
			}
		});
		return response;
	}

	async post() {
		const response = await fetch(`${this.BASE_URL}/`, {
			method: 'post',
			headers: {
				'content-type': 'application/json'
			}
		});
		return response;
	}

	async delete(id) {
		const response = await fetch(`${this.BASE_URL}/${id}`, {
			method: 'delete',
			headers: {
				'content-type': 'application/json'
			}
		});
		return response;
	}

	async put(todo_item) {
		const response = await fetch(`${this.BASE_URL}/`, {
			method: 'put',
			headers: {
				'content-type': 'application/json'
			},
			body: JSON.stringify(todo_item)
		});
		return response;
	}
};