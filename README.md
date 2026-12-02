# Smart Waste Management System ♻️

## Project Description
Smart Waste Management System is a Python command-line application that helps
users record and understand the waste they collect. Users can classify waste
as biodegradable, recyclable, or non-recyclable, receive basic disposal
suggestions, and view quantity summaries.

This beginner-friendly academic project demonstrates how programming can
support environmental awareness and responsible waste handling.

## Technologies Used
- Python 3
- Functions and conditional statements
- Lists and dictionaries
- File handling for saving records
- Basic input validation

No external Python packages are required.

## Features
1. **Add waste records** — record an item, its category, and its quantity in kg.
2. **Waste classification** — choose biodegradable, recyclable, or non-recyclable.
3. **Disposal suggestions** — see a general recommended next step for each category.
4. **Collection report** — view all saved waste records.
5. **Waste summary** — calculate totals by category and the overall quantity.
6. **Persistent storage** — records are saved in `waste_data.txt` and loaded next time.

## How to Run
1. Install Python 3.
2. Download or clone this repository.
3. Open a terminal in the project folder.
4. Run the program:

   ```bash
   python main.py
   ```

   If your system uses the `python3` command, run:

   ```bash
   python3 main.py
   ```

5. Select an option from the menu and follow the prompts.

## Project Structure
```text
smart-waste-management-system/
├── main.py          # Main Python application
├── README.md        # Project documentation
└── waste_data.txt   # Created automatically when the first record is saved
```

## Sample Usage
- Choose `1` to add a waste record.
- Enter `Vegetable peels`, choose `Biodegradable`, and enter `2.5` kg.
- Choose `3` to see the category totals.
- Exit and run the program again; saved records will still be available.

## Important Note
Disposal suggestions are general educational guidance. Follow your local
municipal rules and recycling instructions, which may differ by location.

## Future Enhancements
- Add a graphical user interface.
- Generate monthly waste reports.
- Add charts to compare waste categories.
- Include collection dates and locations.
