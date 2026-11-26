document.querySelector("html").setAttribute("data-bs-theme", "dark");

class JsonTable {
	// get options parameters
	constructor(options) {
		this.localSave = resetFilter === true ? {} : JSON.parse(localStorage.getItem('filters')) || {};
		this.jsonUrl = options.jsonUrl || "";
		this.addUrl = options.addUrl || "";
		this.seeUrl  = options.seeUrl || "";
		this.editUrl = options.editUrl || undefined;
		this.printUrl = isChrome === true ? options.printUrl || undefined : undefined; // printUrl icon 
		this.perPageSelect = [25, 50, 100, 500, 1000];
		this.rowsPerPage = this.perPageSelect[0];
		this.container = document.querySelector(options.container || "#jsonTable");
		this.globalSearchInput = document.querySelector(
			options.globalSearch || "#globalSearch"
		);
		this.paginationContainer = document.querySelector(
			options.pagination || "#pagination"
		);
		this.columns = options.columns || []; // Array of objects defining column settings
		this.see = options.see || false; // see icon 
		this.select = options.select || false; // edit icon 
		this.toastWrapper = options.toastWrapper || ""; // Added toastWrapper
		this.toastBody = options.toastBody || ""; // Added toastBody

		this.data = options.data || [];
		this.currentPage = 1;
		this.sortColumn = null;
		this.sortOrder = "asc";
		this.filteredPages = 0;
		this.filteredData = [];

		this.menuOptions = options.menuOptions || [];
		this.menu = document.querySelector(".context-menu");
		this.menuOption = document.querySelector(".context-menu-option");
		this.menuVisible = false;		
		this.selectedId = 0;
		this.specInfos = {}; // get infos key
		this.init();
	}

	// is datas filtered ?
	filtered() {
		return ( this.filteredData.length !== this.data.length)
	}
	// remove all filters on the page
	cleanFilter() {
		if (resetFilter != true) {
			delete this.localSave[getElementText("nameType")];
			localStorage.setItem('filters', '{}');
			getElement("globalSearch").value = "";
		}
		this.jsonUrl = window.location.origin + `/list/${getElementText("nameType")}`;
	}
	// remove one filter
	removeToFilter(key) {
		const nameType = getElementText("nameType");
		if(this.localSave[nameType]) {
			delete this.localSave[nameType][key];
		}
	}
	
	writeFilter() {
		// save filters to survive page change
		if (resetFilter != true)
			localStorage.setItem('filters', JSON.stringify(this.localSave));
	}
	// add a filter to filter list
	addToFilter(key, value) {
		const nameType = getElementText("nameType");
		if(!this.localSave[nameType])
			this.localSave[nameType] = {};

		if (String(value).trim() === "")
			delete this.localSave[nameType][key];
		else 
			this.localSave[nameType][key] = value;

		this.writeFilter();
	}
	// raz button
	razFilter() {
		this.cleanFilter();
		this.filteredData = [...this.data];	
		this.filterDatas();
	}
	// contextual menu show
	toggleMenu (command ) {
	  this.menu.style.display = command === "show" ? "block" : "none";
	  this.menuVisible = !this.menuVisible;
	};
	// contextual menu positioning
	setPosition({ top, left }) {
	  this.menu.style.left = `${left}px`;
	  this.menu.style.top = `${top}px`;
	  this.toggleMenu("show");
	};
	// post excel export 
	async exportExcel() {
		const temp = await postDatas(window.location.origin + '/selection', {ids: this.filteredData.map(e => e.id)});
		if (temp) window.location.href = window.location.origin + "/" + getElementText("nameType") + "/export/" +  temp[0].id;
	};
	// start is here
	async init() {
		await this.fetchData();
		this.renderTable();
		this.addGlobalSearchListener();
		
		if (Object(this.menuOptions).length > 0)
			Object(this.menuOptions).forEach(e => {
				const li = document.createElement("li");
				li.textContent = e.title;
				if (e.url)
					li.setAttribute("url", e.url);
				if (e.filter)
					li.setAttribute("filter", e.filter);
				li.className = "context-menu-option";
				contextMenu.appendChild(li);
			});

		jsonTable.addEventListener("click", e => {
		  if (this.menuVisible) this.toggleMenu("hide");
		});

		if (getElement("raz")) 
			raz.addEventListener("click", () => {
				this.razFilter();
				this.renderTable("all");
			});

		if (getElement("exportExcel")) 
			exportExcel.addEventListener("click", async () => {
				await this.exportExcel();
			});

		if (this.menu) 
			this.menu.addEventListener("click", e => {
				const url = e.target.getAttribute("url") ;
				if (this.menuVisible) 
					this.toggleMenu("hide");

				if (url && url !== "") {
					this.cleanFilter();
					window.location.href = `${url}${url.includes('?') ? this.selectedId : ''}`;
				} else {
					const filter = e.target.getAttribute("filter") ;
					if (filter && filter !== "") 
						this.filterCall(filter);
				}
			});
		
		if(Object(this.menuOptions).length > 0)
			jsonTable.addEventListener("contextmenu", e => {
				e.preventDefault();
				this.selectedId = e.target.parentElement.id;
			const origin = { left: e.pageX, top: e.pageY };
			this.setPosition(origin);
			return false;
			});
		
		if (getElement("ajouter")) document.getElementById('ajouter').addEventListener('click', async function() {
			window.location.href = ajouter.getAttribute("href");
		});
		
		this.filterDatas();
		this.modal = document.querySelector(".modal");
		this.overlay = document.querySelector(".overlay");
	};

	// calling filter
	filterCall(name) {
        if (name) {
            const visitor = this[`filter${name}`];
            if (visitor) {
                visitor.call(this);
            } else {
                Log( `Filter Error error filter${name}`);
            }
        }
    };

	filterIdentification12() {
		const filtered = this.filterById(Number(this.selectedId));
		setElementValue(globalSearch, filtered[0].identification.slice(0,12));
		this.filterDatas(globalSearch.value);
	};

	async postStore() {
		const corespondance = {};
		const elems = document.querySelectorAll('.excel-control');
        elems.forEach((elem) => {
			if (elem.value.includes("|")) {
				const names = elem.value.split("|");
				corespondance[names[1]] = names[0];
			}
        });

		// converti les echantillons en chiffres
		if (corespondance["echantillon"])
			this.filteredData.forEach(e => e[corespondance["echantillon"]] = +e[corespondance["echantillon"]] );

		const datas = {
			datas: this.filteredData,
			columns: corespondance
		};

        const response = await fetch(window.location.origin + `/excel`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(datas),
        });		
		return await response.text();
	};

	async addData(element) {
		try {
			const response = await fetch(this.addUrl + element.value);
			const data = await response.json();
			this.data.push(data);
			this.filteredData = [...this.data];	
			this.renderTable();
			element.value = "";
		} catch (error) {
			console.error("Error fetching JSON data:", error);
		}
	};

	async fetchData() {
		if (this.jsonUrl.trim() === "") {
			this.filteredData = [...this.data];			
			if (!this.addUrl ||this.addUrl.trim() == "") return;

			// change region value
			if (getElement('addSample'))
				getElement('addSample').addEventListener('keydown', async (event) => {
					// if return and france
					if(event.keyCode == 13) {
						await this.addData(event.target);
					}
				});
			return;
		}

		try {
			const response = await fetch(this.jsonUrl);
			this.data = await response.json();
			this.filteredData = [...this.data];
		} catch (error) {
			console.error("Error fetching JSON data:", error);
		}
	};

    // Per Page Select
    createPerPageSelect() {
		perPageSelect.addEventListener("change", (e) => {
			this.rowsPerPage = e.target.value;
			this.renderTable();
		});
	};

	renderTable(which = "all") {
		if (which == "all") {
			this.renderHeader();
			this.renderRows();
			this.createPerPageSelect();
			this.renderPagination();
		} else {
			this.renderRows();
			this.renderPagination();
			this.createPerPageSelect();
		}
	};

	headerAttribute() {
		return 'white-space: nowrap; width: 1%; font-weight: lighter;font-size: 14px;';
	};

	// async site(element) {
	// 	const colName = element.value.split('|')[0];
	// 	const uniqueValues = [...new Set(this.data.map((row) => row[colName]))];
	// 	const temp = await postDatas(`${window.location.origin}/site/rapprochement`, {unique: uniqueValues});
	// 	if (temp) showModalList("Fichier Excel", "Base de données", temp, 'Trouvé');
	// };

	renderHeader() {
		const nameType = getElementText("nameType");
		const tableHeader = this.container.querySelector("thead");
		tableHeader.innerHTML = "<tr></tr>";
		const headerRow = tableHeader.querySelector("tr");
		if (this.editUrl)
			headerRow.insertAdjacentHTML("afterbegin", `<th><button class="btn btn-success icon_edit btn-sm" id="editAll"></button></th>`);

		if (this.select === true) 
			headerRow.insertAdjacentHTML("afterbegin", `<th style="${this.headerAttribute()}"><label>Filter</label><select id="id-select" class="form-control excel-control"> <option value="">tout</option> <option value="true">✔️️</option> <option value="false">❌</option> </select></th>`);

		this.columns.filter(e => e.key.toUpperCase() !== 'ID').forEach((column) => {
			if (column.infos && column.infos !== "") {
				this.specInfos[column.infos] = column.key;
			} 
			if (column.searchType !== "hidden" && !column.infos) {
				const th = document.createElement("th");				
				th.style.cssText = 'font-size: 12px;';
				const label = document.createElement("label");
				label.innerHTML = column.key;
				th.appendChild(label);
				label.addEventListener("click", (e) => this.toggleSort(label) );

				switch (column.searchType) {
					case "infos":
					break;
					case "button":
						if (column.header) {
							const buttonEdit = document.createElement("button");
							buttonEdit.className = "btn btn-success btn-sm";
							buttonEdit.innerHTML = '<i title="editer toute la selection" class="bi bi-eye" id="seeAll"></i>';
							th.appendChild(buttonEdit);					
						}	
					break;
					case "select": {
						const selectSelect = document.createElement("select");
						selectSelect.style.cssText = 'font-size: 14px;';
						selectSelect.className = "form-control filter";
						if (this.localSave[nameType] && Object.keys(this.localSave[nameType]).includes(column.key)) {							
							selectSelect.innerHTML = `<option value="">${this.localSave[nameType][column.key]}</option>`;
						} else 
							selectSelect.innerHTML = `<option value="">Tous</option>`;
						const uniqueValues = [...new Set(this.data.map((row) => row[column.key]))];
						uniqueValues.forEach((value) => {
							const option = document.createElement("option");
							option.textContent = value;
							option.value = value;
							selectSelect.appendChild(option);
						});
						selectSelect.addEventListener("change", (e) => {
							this.addToFilter(column.key, e.target.value);
							this.filterDatas();
						});
						th.appendChild(selectSelect);
						break;
					}
					case "excel": {
						th.setAttribute("style", this.headerAttribute());
						const selectExcel = document.createElement("select");
						selectExcel.className = "form-control";
						selectExcel.classList.add("excel-control");
						selectExcel.innerHTML = `<option value="">Aucun</option>`;
						Object.keys(_CONFIGURATION.stickerElements).forEach((value) => {
							const option = document.createElement("option");
							option.textContent = value;
							option.value = column.key + "|" +value;
							selectExcel.appendChild(option);
						});
						th.appendChild(selectExcel);

						selectExcel.addEventListener("change", async (e) => {
							// if (e.target.value.split('|')[1] === "site") {
							// 	await this.site(e.target);
							// }
							if (e.target.value)
								e.target.classList.add("something");
							else
								e.target.classList.remove("something");
							// this.filterBlankColumn();
						});
						break;
					}
					case "boolean": {
						const selectBoolean = document.createElement("select");
						selectBoolean.style.cssText = 'font-size: 14px;';
						selectBoolean.className = "form-control filter";
						selectBoolean.innerHTML = `<option value="">Tous</option><option value="true">✔️️</option> <option value="false">❌</option>`;
						if (this.localSave[nameType] && this.localSave[nameType][column.key])
							selectBoolean.value = this.localSave[nameType][column.key];
						selectBoolean.addEventListener("change", (e) => {
							const tmp = e.target.value === "true" ? true : e.target.value === "false" ? false : '';
							if (typeof tmp === "boolean") this.addToFilter(column.key, tmp); else this.removeToFilter(column.key);
							this.filterDatas();
						}
						);
						th.appendChild(selectBoolean);
						break;
					}
					default: {
						const input = document.createElement("input");
						input.type = "text";
						input.style.cssText = 'font-size: 14px;';
						if (this.localSave[nameType] && this.localSave[nameType][column.key])
							input.value = this.localSave[nameType][column.key];
						input.className = "form-control filter";
						input.placeholder = `${column.key}`;
						input.addEventListener("input", (e) => {
							this.addToFilter(column.key, e.target.value);
							this.filterDatas();
						});

						th.appendChild(input);
						break;
					}
				}
				headerRow.appendChild(th);
			}
		});

		if (this.printUrl) 
			headerRow.insertAdjacentHTML("beforeend", `<th><button class="btn btn-success icon_print btn-sm" id="printAll"></button></th>`);

		if (getElement("editAll")) 
			editAll.addEventListener("click", async () => {
				const temp = await postDatas(window.location.origin + '/selection', {ids: this.filteredData.map(e => e.id)});
				if (temp) window.location.href = this.editUrl + "?selection=" + temp[0].id;
			});
		
		if (getElement("printAll")) 
			printAll.addEventListener("click", async () => {
        		const temp = await postDatas(window.location.origin + '/selection', {ids: this.filteredData.map(e => e.id)});
				if (temp) open(window.location.origin + '/print/' + "selection/" + temp[0].id, "Imprimer", _PARAMPRINT,);
			});		
	}

	renderRows() {
		// test if global
		// const disabled = getElement("globalSearch") && globalSearch.value.trim().length > 0;
		// if (disabled) {			
		// }
		// Array.prototype.forEach.call(document.getElementsByClassName("filter"), function(el) {
		// 	if (disabled)
		// 		el.setAttribute("disabled", "");
		// 	else
		// 		el.removeAttribute("disabled");
		// });	
		const tableBody = this.container.querySelector("tbody");
		tableBody.innerHTML = "";
		const start = (this.currentPage - 1) * this.rowsPerPage;
		const end = start + this.rowsPerPage;
		let rows = [...this.filteredData];
		if (this.filtered()) 
			getElement("jsonTable").classList.add("colorFiltered");
		else
			getElement("jsonTable").classList.remove("colorFiltered");

		infos.innerText = rows.length + " sur " + this.data.length;
		// Sorting
		if (this.sortColumn) {
			rows.sort((a, b) => {
				if (this.sortOrder === "asc")
					return a[this.sortColumnClean()] > b[this.sortColumnClean()] ? 1 : -1;
				return a[this.sortColumnClean()] < b[this.sortColumnClean()] ? 1 : -1;
			});
		}

		// Paging
		const totalPages = Math.ceil(rows.length / this.rowsPerPage);
		this.filteredPages = totalPages;


		rows.slice(start, end).forEach((row) => {
			const tr = document.createElement("tr");
			tr.id = row.id;
			if (this.editUrl)
			tr.insertAdjacentHTML(
				"afterbegin",
				`<td><button class="btn btn-primary btn-sm icon_edit edit-btn"></button></td>`
			); else if (this.select === true)
			tr.insertAdjacentHTML(
				"afterbegin",
				`<td><input class="select-btn" type="checkbox" ${String(row.selected) == 'true' ? 'checked' : ''} data-row="${row.id}"></td>`
			);			
			Object(this.columns.filter(e => e.key.toUpperCase() !== 'ID' && e.searchType !== "hidden"  && !e.infos)).forEach((column) => {	
				const key = column.key;
				if (!["selected"].includes(key)) {
					const td = document.createElement("td");
					const tmp = this.columns.find((col) => col.key === key);
					if (tmp) {
						switch (tmp.searchType) {
							case 'infos':

								td.classList.add("infos");
								if(Object.keys(row[key]).length > 0) {
									const ctn = ['<p>Infos</p> <div class="popup"> <ul>'];
									Object.keys(row[key]).forEach(e => {
										if (String(row[key][e]).trim() !== "")
											ctn.push(`<li><strong>${e}</strong> ${row[key][e]}</li>`);
									});
									ctn.push('</ul> </div>');
									td.innerHTML = ctn.join("");
								} else td.innerHTML = '<p class="noInfos">pas d\'infos</p>';
								// td.innerHTML = `<td"><button class="btn btn-primary btn-sm icon_infos infos-btn" infos="${JSON.stringify(row[key])}"></button></td>`;								
								break;							
							case 'button':
								td.innerHTML = `<a href="${tmp.url + row.id}" class="btn btn-primary btn-sm ${tmp.icon}" role="button"></a> `;
								break;								
							case 'date':
								td.textContent = row[key].split('T')[0] 
								break;
							case 'boolean':
								td.textContent = row[key] === true ? '✔️️' : '❌';
								break;						
							default:
								if(Object.keys(this.specInfos).includes(key)) {
									td.classList.add("infos");									
									if (row[this.specInfos[key]] && Object.keys(row[this.specInfos[key]]).length > 0) {
										const ctn = [`<p>${row[key]}</p> <div class="popup"> <ul>`];
										Object.keys(row[this.specInfos[key]]).forEach(e => {											
											if (String(row[this.specInfos[key]][e]).trim() !== "")
												ctn.push(`<li><strong>${e}</strong> ${row[this.specInfos[key]][e]}</li>`);
										});
										ctn.push('</ul> </div>');
										if (ctn.length > 2)
											td.innerHTML = ctn.join("");
										else
											td.textContent = row[key];
									} else td.textContent = row[key];
									// } else td.innerHTML = '<p class="noInfos">pas d\'infos</p>';
								} else td.textContent = row[key];
								break;
						}
					} else td.textContent = row[key];
					tr.appendChild(td);
				}
			});

			if (this.printUrl) 
				tr.insertAdjacentHTML(
					"beforeend",
					`<td"><button class="btn btn-primary btn-sm icon_print print-btn"></button></td>`
				);

			tableBody.appendChild(tr);
		});
		
		if (this.editUrl) this.container
			.querySelectorAll(".edit-btn")
			.forEach((btn) =>
				btn.addEventListener("click", (e) => window.location.href =this.editUrl + "?id=" + e.target.parentNode.closest('tr').id)
			); 

		if (this.select === true) {
				document.getElementById("id-select").addEventListener("change", (e) => this.filterSelected(e.target.value ));
				this.container
			.querySelectorAll(".select-btn")
			.forEach((btn) =>  
				btn.addEventListener("click", (e) => {
					const id = +e.target.getAttribute("data-row");
					this.data.filter((row) => row.id == id )[0].selected = e.target.checked
				}
				)
			);
		} 
		this.container.querySelectorAll(".infos-btn")
			.forEach((btn) =>
				btn.addEventListener("click", (e) => this.openModal(e))
			);		
		
		if (this.printUrl) this.container
			.querySelectorAll(".print-btn")
			.forEach((btn) =>
				btn.addEventListener("click", (e) => open(window.location.origin + '/print' + this.printUrl + e.target.parentNode.closest('tr').id, "Imprimer", _PARAMPRINT))
			);
			
		if (this.filtered()) {
			if (this.editUrl) 
				getElement("editAll").classList.remove("disabled");
			if (this.printUrl) 
				getElement("printAll").classList.remove("disabled");
		} else {
			if (this.editUrl) 
				getElement("editAll").classList.add("disabled");
			if (this.printUrl) 
				getElement("printAll").classList.add("disabled");
		}
	};

	filterSelected(value) {
		// force type		
		value = String(value);
		if (value === "") {
			this.filteredData = [...this.data];
		} else {
			this.filteredData = this.data.filter((row) => String(row.selected) == value);
		}
		this.currentPage = 1; // Reset to first page
		this.renderTable("rows");		
	};

	renderPagination() {
		this.paginationContainer.innerHTML = "";
		const totalPages = this.filteredPages;
		const currentPage = this.currentPage;
		const maxVisiblePages = 6; // Adjust this number as needed

		if (totalPages <= maxVisiblePages) {
			// If total pages are less than or equal to maxVisiblePages, show all pages
			for (let i = 1; i <= totalPages; i++) {
				this.renderPageLink(i, currentPage);
			}
		} else {
			// Determine which pages to display based on current page
			let pagesToShow = [];

			// Always show first 2 pages
			pagesToShow.push(1);
			pagesToShow.push(2);

			// Calculate mid range around current page
			const leftRange = Math.max(currentPage - 2, 3); // Always show at least 2 pages before
			const rightRange = Math.min(currentPage + 2, totalPages - 2); // Always show at least 2 pages after

			// Show range of pages
			for (let i = leftRange; i <= rightRange; i++) {
				pagesToShow.push(i);
			}

			// Always show last 2 pages
			pagesToShow.push(totalPages - 1);
			pagesToShow.push(totalPages);

			// Render the pages with "..." as needed
			for (let i = 0; i < pagesToShow.length; i++) {
				const pageNumber = pagesToShow[i];
				if (i > 0 && pageNumber - pagesToShow[i - 1] > 1) {
					// There's a gap between pages, add "..."
					this.renderPaginationGap();
				}
				this.renderPageLink(pageNumber, currentPage);
			}
		}
	};

	renderPageLink(pageNumber, currentPage) {
		const li = document.createElement("li");
		li.className = "page-item";
		if (pageNumber === currentPage) {
			li.classList.add("active");
		}

		const a = document.createElement("a");
		a.className = "page-link";
		a.textContent = pageNumber;
		a.href = "#";
		a.addEventListener("click", (e) => {
			e.preventDefault();
			this.currentPage = pageNumber;
			this.renderRows();
			this.renderPagination();
			this.updateActivePage(pageNumber);
		});

		li.appendChild(a);
		this.paginationContainer.appendChild(li);
	};

	renderPaginationGap() {
		const li = document.createElement("li");
		li.className = "page-item disabled";
		const span = document.createElement("span");
		span.className = "page-link";
		span.textContent = "...";
		li.appendChild(span);
		this.paginationContainer.appendChild(li);
	};

	updateActivePage(page) {
		const paginationItems = this.paginationContainer.querySelectorAll(
			".page-item"
		);
		paginationItems.forEach((item) => {
			item.classList.remove("active");
			const link = item.querySelector(".page-link");
			if (link.textContent === String(page)) {
				item.classList.add("active");
			}
		});
	};

	// create filters listeners
	addGlobalSearchListener() {
		if (this.globalSearchInput) {
			this.globalSearchInput.addEventListener("input", async (e) => {
				const search = e.target.value.trim();
				if (search === "") {
					this.cleanFilter();					
					try {
						const response = await fetch(this.jsonUrl);
						this.data = await response.json();
						this.filteredData = [...this.data];
					} catch (error) {
						console.error("Error fetching JSON data:", error);
					}
					this.renderTable("rows");					
				} else if (search && search.length > 2) {
					this.jsonUrl = window.location.origin + `/list/${getElementText("nameType")}/search/` + search;
					this.addToFilter("global", search);
					await this.fetchData();
					this.renderTable("rows");
				}
			});
		}
	};

	// get row by his id
	getRow(id) {
		this.filteredData = this.data.filter((row) => row.id === id );
		this.currentPage = 1;
		this.renderTable();
	};

	// filter data by his id
	filterById(id) {
		id = Number(id);
		return this.data.filter((row) => row.id == id);
	};

	// remove all blank or non present column from seleted excel
	filterBlankColumn() {		
		const listCols = [];
		const elems = document.querySelectorAll('.excel-control');
		elems.forEach(elem => {
			listCols.push(elem.value);
			// if (elem.value !== "") listCols.push(elem.value);
		});
		this.filteredData = 
		this.data.filter((item) => {
			let good = true;
			listCols.forEach(listCol => {
				const nameSplit = listCol.split("|");
				// exclut les blancs et null
				if (!item[nameSplit[0]] || item[nameSplit[0]] === null) good = false;
				// garde que les nombre en cas de colonne echantillon
				if (nameSplit[1] === "echantillon" && isNaN(item[nameSplit[0]]) === true) good = false; 
			});
			if (good === true) return item;
		})
		this.currentPage = 1; // Set to first page
		this.renderTable("rows");
	};
	

	filterDatas(value) {
		if (value && value.trim() !== "")
			this.addToFilter("global", value.toLowerCase());

		const nameType = getElementText("nameType");
		if (nameType) {
			if (this.localSave[nameType] && this.localSave[nameType]["global"]) {
				this.filteredData = this.data.filter((row) =>
					Object.values(row).some((field) => String(field).toLowerCase().includes(this.localSave[nameType]["global"]))
				);

				const elem = getElement("globalSearch");
				if (elem) elem.value = this.localSave[nameType]["global"];
				
			} else if (this.localSave && Object.keys(this.localSave).length > 0) {

				this.filteredData = this.data;
				if (this.localSave[nameType])
					Object.keys(this.localSave[nameType]).forEach(key => {
				
						if (this.localSave[nameType][key] !== "")
							this.filteredData = this.filteredData.filter(row => {
								// test data type
								switch (typeof row[key] ) {
									case 'string':
										return row[key].toLowerCase().includes(this.localSave[nameType][key].toLowerCase());
									case 'boolean':
										return row[key] === this.localSave[nameType][key]
									case 'number':
										return +row[key] == this.localSave[nameType][key]
									case 'object':
										return JSON.stringify(row[key]).toLowerCase().includes(this.localSave[nameType][key].toLowerCase());
									default:
										return this.localSave[nameType][key].includes(row[key])
								}
						});
					});
			}
			// Re-render table rows and pagination after filtering
			this.currentPage = 1; // Set to first page
			this.renderTable("rows");
		}
	};

	// foot page
	adjustTfootSearchFields() {
		// Adjust tfoot search fields
		const tfoot = this.container.querySelector("tfoot");
		// If edit column is at the start, move tfoot search fields over by 1
		const th = document.createElement("th");
		th.textContent = ""; // Adjust as needed based on your table structure
		tfoot.insertBefore(th, tfoot.firstElementChild); // Adjust based on your specific structure
	};

	sortColumnClean() {
		return this.sortColumn.innerText.replace('🠋','').replace('🠉','');
	}

	// sort data  // not use
	toggleSort(column) {
		// clean actual sort column header
		if(this.sortColumn)
			this.sortColumn.innerText = this.sortColumnClean(); 

		if (this.sortColumn === column) {
			this.sortOrder = this.sortOrder === "asc" ? "desc" : "asc";
		} else {
			this.sortColumn = column;
			this.sortOrder = "asc";
		}
		this.sortColumn.innerText = `${this.sortOrder === "asc" ? "🠋" : "🠉"}${this.sortColumnClean()}`;
		this.renderRows();
	};
}


