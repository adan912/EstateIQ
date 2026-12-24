from pydantic import BaseModel, Field, model_validator

class Property(BaseModel):
    city: str = Field(min_length=1, max_length=100)
    statezip: str = Field(min_length=1, max_length=30)
    bedrooms: int = Field(ge=1, le=30)
    bathrooms: float = Field(gt=0, le=30)
    sqft_living: int = Field(ge=100, le=100000)
    sqft_lot: int = Field(ge=100, le=10000000)
    floors: float = Field(ge=1, le=10)
    waterfront: int = Field(ge=0, le=1)
    view: int = Field(ge=0, le=4)
    condition: int = Field(ge=1, le=5)
    sqft_basement: int = Field(ge=0)
    yr_built: int = Field(ge=1700, le=2014)
    yr_renovated: int = Field(ge=0, le=2014)

    @model_validator(mode='after')
    def consistent(self):
        if self.sqft_basement >= self.sqft_living:
            raise ValueError('Basement area must be smaller than living area.')
        if self.yr_renovated and self.yr_renovated < self.yr_built:
            raise ValueError('Renovation year cannot precede the year built.')
        return self

class Comparison(BaseModel):
    properties: list[Property] = Field(min_length=1, max_length=3)
