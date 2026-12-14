/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/trustfund.json`.
 */
export type Trustfund = {
  "address": "B1qube1pAtQM3PAoXYMQERnHp59Tcg5YXknJnq52Ytez",
  "metadata": {
    "name": "trustfund",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Trust Fund study vault escrow"
  },
  "instructions": [
    {
      "name": "createStudy",
      "discriminator": [
        35,
        135,
        157,
        59,
        235,
        207,
        253,
        28
      ],
      "accounts": [
        {
          "name": "brand",
          "writable": true,
          "signer": true
        },
        {
          "name": "study",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  116,
                  117,
                  100,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "brand"
              },
              {
                "kind": "arg",
                "path": "studyId"
              }
            ]
          }
        },
        {
          "name": "usdcMint"
        },
        {
          "name": "studyVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "study"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "usdcMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "rent",
          "address": "SysvarRent111111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "studyId",
          "type": {
            "array": [
              "u8",
              16
            ]
          }
        },
        {
          "name": "expectedAmount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "fundStudy",
      "discriminator": [
        250,
        108,
        74,
        72,
        217,
        129,
        218,
        54
      ],
      "accounts": [
        {
          "name": "brand",
          "writable": true,
          "signer": true,
          "relations": [
            "study"
          ]
        },
        {
          "name": "study",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  116,
                  117,
                  100,
                  121
                ]
              },
              {
                "kind": "account",
                "path": "brand"
              },
              {
                "kind": "account",
                "path": "study.study_id",
                "account": "study"
              }
            ]
          }
        },
        {
          "name": "usdcMint",
          "relations": [
            "study"
          ]
        },
        {
          "name": "brandUsdc",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "brand"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "usdcMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "studyVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "study"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "usdcMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "study",
      "discriminator": [
        106,
        2,
        73,
        193,
        206,
        176,
        189,
        46
      ]
    }
  ],
  "events": [
    {
      "name": "studyCreated",
      "discriminator": [
        69,
        249,
        68,
        73,
        220,
        222,
        144,
        231
      ]
    },
    {
      "name": "studyFunded",
      "discriminator": [
        27,
        28,
        27,
        142,
        46,
        207,
        148,
        71
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "wrongMint",
      "msg": "USDC mint does not match study"
    },
    {
      "code": 6001,
      "name": "invalidBrand",
      "msg": "Only the study brand wallet may fund"
    },
    {
      "code": 6002,
      "name": "invalidAmount",
      "msg": "Deposit amount must be positive"
    },
    {
      "code": 6003,
      "name": "overpayment",
      "msg": "Deposit would exceed expected study funding"
    },
    {
      "code": 6004,
      "name": "overflow",
      "msg": "Amount overflow"
    },
    {
      "code": 6005,
      "name": "underpayment",
      "msg": "Full expected deposit not received"
    }
  ],
  "types": [
    {
      "name": "study",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "brand",
            "type": "pubkey"
          },
          {
            "name": "studyId",
            "type": {
              "array": [
                "u8",
                16
              ]
            }
          },
          {
            "name": "usdcMint",
            "type": "pubkey"
          },
          {
            "name": "expectedAmount",
            "type": "u64"
          },
          {
            "name": "fundedAmount",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "studyCreated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "study",
            "type": "pubkey"
          },
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "brand",
            "type": "pubkey"
          },
          {
            "name": "expectedAmount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "studyFunded",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "study",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "fundedAmount",
            "type": "u64"
          }
        ]
      }
    }
  ]
};
