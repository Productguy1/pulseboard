// ==========================================
// 1. SUBSCRIPTION DATA
// ==========================================

const defaultSubscriptions = [
    { id: 1, name: "John Sproto", email: "johnsproto@gmail.com", plan: "Free", price: 0, active: true },
    { id: 2, name: "Noah Wilson", email: "noah.wilson27@gmail.com", plan: "Pro", price: 29, active: true },
    { id: 3, name: "Sofia Garcia", email: "sofia.garcia@outlook.com", plan: "Enterprise", price: 99, active: true },
    { id: 4, name: "Liam Chen", email: "liam.chen84@gmail.com", plan: "Pro", price: 29, active: true },
    { id: 5, name: "Maya Patel", email: "maya.patel@yahoo.com", plan: "Pro", price: 29, active: false }
];

let subscriptions = structuredClone(defaultSubscriptions);


// ==========================================
// 2. DOM ELEMENTS
// ==========================================

// Table and KPI elements
const subscriptionsBody = document.querySelector("#subscriptions-body");

// Search and filters
const searchInput = document.querySelector("#search-input");
const statusFilter = document.querySelector("#status-filter");
const planFilter = document.querySelector("#plan-filter");
const filterButton = document.querySelector("#filter-btn");
const filterPanel = document.querySelector("#filter-panel");
const clearBtn = document.querySelector("#clear-filters");

// Pagination
const prevBtn = document.querySelector("#prev-page");
const nextBtn = document.querySelector("#next-page");
const pageInfo = document.querySelector("#pagination-info");
const pageCounter = document.querySelector("#page-counter");

// Add/Edit form
const addSubscription = document.querySelector("#add-subscription");
const subContainer = document.querySelector("#subscription-form-container");
const cancelBtn = document.querySelector("#cancel-subscription-btn");
const subscriptionForm = document.querySelector("#subscription-form");
const nameInput = document.querySelector("#customer-name");
const emailInput = document.querySelector("#customer-email");
const planInput = document.querySelector("#subscription-plan");
const statusInput = document.querySelector("#subscription-status");

// restore data
const restoreBtn = document.querySelector("#reset-btn")


// ==========================================
// 3. APPLICATION STATE
// ==========================================

let currentPage = 1;
const itemsPerPage = 3;
let totalFilteredItems = subscriptions.length;

// null means Add mode; a numeric ID means Edit mode.
let editingSubscriptionId = null;


// ==========================================
// 4. DATA HELPERS
// ==========================================

function filterByStatus(subscriptions, status) {
    if (status === "all") {
        return subscriptions;
    }

    if (status === "active") {
        return subscriptions.filter(
            (subscription) => subscription.active === true
        );
    }

    if (status === "inactive") {
        return subscriptions.filter(
            (subscription) => subscription.active === false
        );
    }

    return [];
}

function filterByPlan(subscriptions, plan) {
    if (plan === "all") {
        return subscriptions;
    }

    return subscriptions.filter(
        (subscription) => subscription.plan === plan
    );
}

function paginateItems(items, currentPage, itemsPerPage) {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;

    const pageResults = items.slice(startIndex, endIndex);

    return pageResults;
}

function getSubscriptionById(subscriptions, id) {
    const subscription = subscriptions.find(
        sub => sub.id === id
    );

    return subscription;
}

function getSubscriptionStats(subscriptions) {
    // Validate input
    if (!Array.isArray(subscriptions)) {
        throw new Error("Subscriptions must be an array.")
    }

    const totalCustomers = subscriptions.length

    const activeCustomers = subscriptions.filter(
        (customer) => customer.active === true
    ).length

    let revenue = 0;

    for (const customer of subscriptions) {
        if (customer.active === true) {
            revenue += customer.price
        }
    }

    const proCustomers = subscriptions.filter(
        (customer) =>
            customer.active === true && customer.plan === "Pro"
    ).length

    return {
        totalCustomers,
        activeCustomers,
        monthlyRevenue: revenue,
        proCustomers
    }
}


// ==========================================
// 5. RENDERING FUNCTIONS
// ==========================================

function renderSubscriptions(items) {
    const tbody = subscriptionsBody;

    tbody.replaceChildren();

    for (const subscription of items) {
        const row = document.createElement("tr");

        const checkboxCell = document.createElement("td")
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.classList.add("checkbox");
        checkbox.setAttribute(
            "aria-label",
            `Select ${subscription.name}`
        );

        checkboxCell.append(checkbox);

        const nameCell = document.createElement("td");
        nameCell.textContent = subscription.name;

        const emailCell = document.createElement("td");
        emailCell.textContent = subscription.email;

        const planCell = document.createElement("td");
        planCell.textContent = subscription.plan;

        const statusCell = document.createElement("td")
        const status = document.createElement("span");

        status.classList.add("status");

        if (subscription.active) {
            status.classList.add("active-status");
            status.textContent = "Active";
        } else {
            status.classList.add("inactive-status");
            status.textContent = "Inactive";
        }
        statusCell.append(status);

        const actionCell = document.createElement("td")
        const action = document.createElement("button")

        action.textContent = "Edit";

        action.setAttribute(
            "aria-label",
            `Edit subscription for ${subscription.name}`
        );
        action.type = "button"
        action.classList.add("action-btn")

        //event listener for the action button
        action.addEventListener("click", () => {
            const selectedSubscription = getSubscriptionById(
                subscriptions,
                subscription.id
            );

            if (!selectedSubscription) return;

            openEditForm(selectedSubscription);
        });

        const deleteBtn = document.createElement("button");

        deleteBtn.textContent = "Delete";
        deleteBtn.type = "button";
        deleteBtn.classList.add("delete-btn");

        deleteBtn.addEventListener("click", () => {
            const confirmed = confirm(
                `Are you sure you want to delete ${subscription.name}?`
            );

            if (!confirmed) return;

            // 1. Delete the subscription
            subscriptions = deleteSubscription(
                subscriptions,
                subscription.id
            );

            // 2. Save the updated array
            saveSubscriptions();

            // 3. Update the dashboard
            const stats = getSubscriptionStats(subscriptions);
            renderStats(stats);
            updateSubscriptionTable();
        });

        actionCell.append(action, deleteBtn);

        const priceCell = document.createElement("td");

        priceCell.textContent = `$${subscription.price}/mon`;

        row.append(
            checkboxCell,
            nameCell,
            emailCell,
            planCell,
            priceCell,
            statusCell,
            actionCell
        );

        tbody.append(row);
    }
}

function renderStats(stats) {
    const totalCustomers = document.getElementById("total-customers")
    totalCustomers.textContent = stats.totalCustomers

    const activeCustomers = document.getElementById("active-customers")
    activeCustomers.textContent = stats.activeCustomers

    const mrr = document.getElementById("monthly-revenue")
    mrr.textContent = `$${stats.monthlyRevenue}`;

    const activeProCustomers = document.getElementById("pro-customers")
    activeProCustomers.textContent = stats.proCustomers
}


// ==========================================
// 6. DASHBOARD UPDATE
// ==========================================

function updateSubscriptionTable() {
    // 1. Get the current input values
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;
    const selectedPlan = planFilter.value;

    // 2. Apply the status filter first
    const statusResults = filterByStatus(
        subscriptions,
        selectedStatus
    )
    const planResults = filterByPlan(statusResults, selectedPlan);

    // 3. Apply search to those results
    const searchResults = planResults.filter((subscription) => {
        const name = subscription.name.toLowerCase();
        const email = subscription.email.toLowerCase();

        return (
            name.includes(searchTerm) ||
            email.includes(searchTerm)
        );
    });

    totalFilteredItems = searchResults.length;

    //calculate the right pages for pagination

    const totalPages = Math.ceil(
        totalFilteredItems / itemsPerPage
    );

    if (currentPage > totalPages) {
        currentPage = Math.max(1, totalPages);
    }

    const pageResults = paginateItems(
        searchResults,
        currentPage,
        itemsPerPage
    );

    // 4. Update the table
    renderSubscriptions(pageResults);


    // disable the prev and next pagination buttons
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;

    //updates texts in pagination
    const startItem = totalFilteredItems === 0
        ? 0
        : (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(
        currentPage * itemsPerPage,
        totalFilteredItems
    );

    pageInfo.textContent = `${startItem} - ${endItem}`;
    pageCounter.textContent = `${totalFilteredItems}`

}


// ==========================================
// 7. EDIT FORM
// ==========================================

function openEditForm(subscription) {
    editingSubscriptionId = subscription.id;

    // Fill the four fields
    nameInput.value = subscription.name
    emailInput.value = subscription.email
    planInput.value = subscription.plan
    statusInput.value = subscription.active ? "active" : "inactive"

    // Show the form
    subContainer.hidden = false

}

// ==========================================
// 8. DELETE SUBSCRIPTION
// ==========================================

function deleteSubscription(items, id) {
    const newArr = items.filter((customer) => customer.id !== id)

    return newArr;
}

// ==========================================
// 9. EVENT LISTENERS
// ==========================================

// Toggle the filter panel.
filterButton.addEventListener("click", () => {
    filterPanel.hidden = !filterPanel.hidden;
});

// Any change in search or filters starts at page 1.
searchInput.addEventListener("input", () => {
    currentPage = 1;
    updateSubscriptionTable();
});

statusFilter.addEventListener("change", () => {
    currentPage = 1;
    updateSubscriptionTable();
});

planFilter.addEventListener("change", () => {
    currentPage = 1;
    updateSubscriptionTable();
});

clearBtn.addEventListener("click", () => {
    statusFilter.value = "all";
    planFilter.value = "all";
    searchInput.value = "";
    currentPage = 1;
    updateSubscriptionTable();
});

// Pagination navigation stays within the available filtered pages.
prevBtn.addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        updateSubscriptionTable();
    }
});

nextBtn.addEventListener("click", () => {
    const totalPages = Math.ceil(totalFilteredItems / itemsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        updateSubscriptionTable();
    }
});

// Switch between Add mode and Edit mode using the same form.
addSubscription.addEventListener("click", () => {
    editingSubscriptionId = null;
    subscriptionForm.reset();
    subContainer.hidden = false;
});

restoreBtn.addEventListener("click", () => {
    const confirmed = confirm("Are you sure you want to restore original data?");
    if (!confirmed) return;

    localStorage.removeItem("pulseboard-subscriptions");

    subscriptions = structuredClone(defaultSubscriptions);
    currentPage = 1;

    renderStats(getSubscriptionStats(subscriptions));
    searchInput.value = "";
    statusFilter.value = "all";
    planFilter.value = "all";
    updateSubscriptionTable();
});

cancelBtn.addEventListener("click", () => {
    editingSubscriptionId = null;
    subContainer.hidden = true;
});

subscriptionForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const plan = planInput.value;
    const status = statusInput.value;

    const isActive = status === "active";

    let price = 0;

    if (plan === "Pro") {
        price = 29;
    } else if (plan === "Enterprise") {
        price = 99;
    }

    if (!name || !email) {
        alert("Please provide a valid name and email.");
        return;
    }

    //checks for dublicate email

    if (subscriptions.some(sub =>
        sub.email.toLowerCase() === email.toLowerCase() &&
        sub.id !== editingSubscriptionId
    )) {
        alert("This email already exists.");
        return;
    }

    if (editingSubscriptionId === null) {
        // Add mode: create a new record.
        const customerID = Math.max(0, ...subscriptions.map(sub => sub.id)) + 1;
        const newSubscription = { id: customerID, name, email, plan, price, active: isActive };
        subscriptions.push(newSubscription);
        currentPage = 1;
    } else {
        // EDIT MODE
        const existingSubscription = getSubscriptionById(
            subscriptions,
            editingSubscriptionId
        );

        if (!existingSubscription) return;

        existingSubscription.name = name;
        existingSubscription.email = email;
        existingSubscription.plan = plan;
        existingSubscription.price = price;
        existingSubscription.active = isActive;
    }

    saveSubscriptions();

    // Return the form to Add mode after either operation.
    editingSubscriptionId = null;

    // Refresh the KPI cards and table from the updated data.
    const stats = getSubscriptionStats(subscriptions);
    renderStats(stats);
    subscriptionForm.reset();
    subContainer.hidden = true;
    updateSubscriptionTable();

});


// ==========================================
// 9. INITIALIZATION
// ==========================================


//LOCAL STORAGE

function saveSubscriptions() {
    const totalSubscriptions = JSON.stringify(subscriptions)
    localStorage.setItem("pulseboard-subscriptions", totalSubscriptions)
}

function loadSubscriptions() {
    const savedData = localStorage.getItem(
        "pulseboard-subscriptions"
    );

    if (!savedData) {
        return null;
    }

    try {
        const updatedSub = JSON.parse(savedData);

        // 1. Check that parsed data is an array
        if (!Array.isArray(updatedSub)) {
            return null;
        }

        // 2. Validate that every item matches the subscription schema
        const validSubscriptions = updatedSub.every((sub) => {
            return (
                sub !== null &&
                typeof sub === "object" &&
                typeof sub.id === "number" &&
                Number.isFinite(sub.id) &&
                typeof sub.name === "string" &&
                typeof sub.email === "string" &&
                typeof sub.plan === "string" &&
                typeof sub.price === "number" &&
                Number.isFinite(sub.price) &&
                typeof sub.active === "boolean"
            );
        });

        if (!validSubscriptions) {
            return null;
        }

        return updatedSub;
    } catch (error) {
        console.error("Unable to load subscriptions:", error);
        return null;
    }
}



subscriptions = loadSubscriptions() ?? subscriptions;

// Render once after DOM references, functions and listeners are ready.
renderStats(getSubscriptionStats(subscriptions));
updateSubscriptionTable();