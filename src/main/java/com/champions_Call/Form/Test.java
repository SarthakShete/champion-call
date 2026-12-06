package com.champions_Call.Form;

import lombok.Data;

@Data
public class Test {
    private String name;
}

// Notes


// 1. @JsonManagedReference (The "Forward" Part)
// What it means: Tells Jackson (the JSON serializer) that this field is the owner/parent of the relationship and should be serialized into JSON as normal.

// Where to put it: Place it on the parent entity's collection field (e.g., the List<TeamRoster> roster field inside TeamRegistration.java).

// 2. @JsonBackReference (The "Backward" Part)
// What it means: Tells Jackson to skip/ignore this field during JSON serialization to prevent looping back up to the parent.

// Where to put it: Place it on the child entity's reference back to the parent (e.g., the TeamRegistration teamRegistration field inside TeamRoster.java).